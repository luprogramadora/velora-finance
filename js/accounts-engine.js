"use strict";

// =========================================
// VELORA - MOTOR DE CONTAS RECORRENTES
// =========================================

const VeloraAccounts = (() => {

    const categories = [
        "Moradia",
        "Água",
        "Energia",
        "Internet",
        "Telefone",
        "Alimentação",
        "Supermercado",
        "Transporte",
        "Saúde",
        "Educação",
        "Crianças",
        "Assinaturas",
        "Seguros",
        "Dívidas",
        "Outros"
    ];

    // DATA LOCAL

    function today() {

        const now = new Date();

        return [
            now.getFullYear(),
            String(now.getMonth() + 1).padStart(2, "0"),
            String(now.getDate()).padStart(2, "0")
        ].join("-");

    }

    function currency(value) {

        return new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL"
        }).format(value);

    }

    function toCents(value) {

        return Math.round(Number(value) * 100);

    }

    function validAmount(value) {

        const cents = toCents(value);

        return Number.isSafeInteger(cents) &&
            cents > 0 &&
            cents <= 99999999900;

    }

    function validDate(value) {

        if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return false;
        }

        const [year, month, day] = value
            .split("-")
            .map(Number);

        const date = new Date(year, month - 1, day);

        return date.getFullYear() === year &&
            date.getMonth() === month - 1 &&
            date.getDate() === day;

    }

    // CONSULTAR REGISTROS

    function getAccounts() {

        return VeloraStorage.get("accounts");

    }

    function getTransactions() {

        return VeloraStorage.get("transactions");

    }

    function getAccount(id) {

        return getAccounts().find(
            account => account.id === id
        ) || null;

    }

    // CADASTRAR CONTA

    function createAccount(data) {

        const name = String(data.name || "").trim();

        if (!name || name.length > 100) {
            throw new Error("Informe um nome válido.");
        }

        if (!validAmount(data.amount)) {
            throw new Error("Informe um valor válido.");
        }

        if (!categories.includes(data.category)) {
            throw new Error("Selecione uma categoria.");
        }

        if (!validDate(data.dueDate)) {
            throw new Error("Informe um vencimento válido.");
        }

        if (!["single", "recurring"].includes(data.type)) {
            throw new Error("Tipo de conta inválido.");
        }

        const endDate = data.type === "recurring"
            ? data.endDate || ""
            : "";

        if (
            endDate &&
            (
                !validDate(endDate) ||
                endDate < data.dueDate
            )
        ) {
            throw new Error(
                "O encerramento deve ser igual ou posterior ao primeiro vencimento."
            );
        }

        const account = VeloraStorage.add("accounts", {

            name,

            amount: toCents(data.amount) / 100,

            category: data.category,

            dueDate: data.dueDate,

            type: data.type,

            valueType: data.valueType === "variable"
                ? "variable"
                : "fixed",

            endDate,

            notes: String(data.notes || "")
                .trim()
                .slice(0, 500),

            active: true,

            cancelledMonths: []

        });

        if (!account) {
            throw new Error("Não foi possível salvar a conta.");
        }

        return account;

    }

    // CALCULAR VENCIMENTO MENSAL

    function getDueDate(account, monthKey) {

        if (monthKey < account.dueDate.slice(0, 7)) {
            return null;
        }

        if (
            account.type === "single" &&
            monthKey !== account.dueDate.slice(0, 7)
        ) {
            return null;
        }

        const [year, month] = monthKey
            .split("-")
            .map(Number);

        const originalDay = Number(
            account.dueDate.slice(8, 10)
        );

        const lastDay = new Date(
            year,
            month,
            0
        ).getDate();

        const day = Math.min(originalDay, lastDay);

        const dueDate =
            monthKey + "-" +
            String(day).padStart(2, "0");

        if (
            account.endDate &&
            dueDate > account.endDate
        ) {
            return null;
        }

        return dueDate;

    }

    // GERAR CONTAS DO MÊS SEM DUPLICAR

    function monthKeyFor(month, year) {
        if (!Number.isInteger(month) || month < 1 || month > 12 ||
            !Number.isInteger(year) || year < 1900 || year > 9999) {
            throw new Error("Mês inválido.");
        }
        return year + "-" + String(month).padStart(2, "0");
    }

    function generateMonths(monthKeys) {
        const accounts = getAccounts();

        const transactions = getTransactions();

        const existing = new Set(

            transactions
                .filter(item => item.accountId)
                .map(item =>
                    item.accountId + ":" +
                    item.accountMonth
                )

        );

        let changed = false;

        for (const monthKey of monthKeys) {
        accounts.forEach(account => {

            if (account.active === false) return;

            if (
                (account.cancelledMonths || [])
                    .includes(monthKey)
            ) {
                return;
            }

            const dueDate = getDueDate(
                account,
                monthKey
            );

            if (!dueDate) return;

            const occurrenceKey =
                account.id + ":" + monthKey;

            if (existing.has(occurrenceKey)) {
                return;
            }

            const now = new Date().toISOString();

            transactions.push({

                id: VeloraStorage.generateId(),

                type: "expense",

                source: "account",

                accountId: account.id,

                accountMonth: monthKey,

                accountType: account.type,

                valueType: account.valueType,

                description: account.name,

                category: account.category,

                amount: account.amount,

                expectedAmount: account.amount,

                date: dueDate,

                dueDate,

                status: "pending",

                notes: account.notes,

                paymentDate: "",

                paymentMethod: "",

                paymentNotes: "",

                createdAt: now,

                updatedAt: now

            });

            existing.add(occurrenceKey);

            changed = true;

        });
        }

        if (
            changed &&
            !VeloraStorage.save(
                "transactions",
                transactions
            )
        ) {

            throw new Error(
                "Não foi possível gerar as contas do mês."
            );

        }

        return transactions;
    }

    function generateMonth(month, year) {
        const key = monthKeyFor(month, year);
        return generateMonths([key]).filter(item =>
            item.source === "account" && item.accountMonth === key
        );
    }

    // Recuperar meses anteriores até hoje e gerar o mês solicitado.
    function syncAccounts(month, year) {
        const now = new Date();
        const current = monthKeyFor(now.getMonth() + 1, now.getFullYear());
        const requested = monthKeyFor(month ?? now.getMonth() + 1,
            year ?? now.getFullYear());
        const keys = new Set([current, requested]);
        const starts = getAccounts().filter(account =>
            account.active !== false && validDate(account.dueDate) &&
            account.dueDate.slice(0, 7) >= "1900-01" &&
            account.dueDate.slice(0, 7) <= current
        ).map(account => account.dueDate.slice(0, 7)).sort();
        if (starts.length) {
            let [y, m] = starts[0].split("-").map(Number);
            while (monthKeyFor(m, y) <= current) {
                keys.add(monthKeyFor(m, y));
                if (monthKeyFor(m, y) === current) break;
                if (++m === 13) { m = 1; y++; }
            }
        }
        return generateMonths([...keys].sort()).filter(item =>
            item.source === "account" && item.accountMonth === requested
        );
    }

    // IDENTIFICAR SITUAÇÃO

    function getStatus(item) {

        if (item.status === "completed") {
            return "paid";
        }

        if (item.dueDate < today()) {
            return "overdue";
        }

        return "pending";

    }

    // RESUMO FINANCEIRO

    function getSummary(month, year) {

        const items = syncAccounts(month, year);

        const paid = items.filter(
            item => getStatus(item) === "paid"
        );

        const pending = items.filter(
            item => getStatus(item) === "pending"
        );

        const overdue = items.filter(
            item => getStatus(item) === "overdue"
        );

        const sum = records => records.reduce(

            (total, item) =>
                total + toCents(item.amount),

            0

        );

        const total = sum(items);

        const paidTotal = sum(paid);

        return {

            total: total / 100,

            paid: paidTotal / 100,

            pending: sum(pending) / 100,

            overdue: sum(overdue) / 100,

            paidCount: paid.length,

            pendingCount: pending.length,

            overdueCount: overdue.length,

            totalCount: items.length,

            recurring: items.filter(
                item =>
                    item.accountType === "recurring"
            ).length,

            progress: total > 0
                ? Math.round(paidTotal / total * 100)
                : 0,

            items

        };

    }

    // PROTEÇÃO FINANCEIRA - ETAPA 11.6.3
    function assertActiveOccurrence(item) {
        const account = getAccount(item.accountId);
        if (!account || account.active === false ||
            (account.cancelledMonths || []).includes(item.accountMonth) ||
            (account.endDate && item.dueDate > account.endDate)) {
            throw new Error("Esta cobrança pertence a uma conta encerrada ou cancelada.");
        }
    }

    function validateFinancialChange(id, changes) {
        if (typeof VeloraFinance === "undefined" ||
            typeof VeloraFinance.validateTransactionChange !== "function") {
            throw new Error("Central financeira indisponível. Nenhuma alteração foi salva.");
        }
        const validation = VeloraFinance.validateTransactionChange(id, changes);
        if (!validation.valid) throw new Error(validation.message);
    }

    // CONFIRMAR PAGAMENTO

    function payAccount(transactionId, data) {

        const item = VeloraStorage.findById(
            "transactions",
            transactionId
        );

        if (!item || item.source !== "account") {
            throw new Error("Conta não encontrada.");
        }

        if (item.status !== "pending") {
            throw new Error("Somente contas pendentes podem ser pagas.");
        }

        if (!validAmount(data.amount)) {
            throw new Error("Informe um valor válido.");
        }

        if (
            !validDate(data.date) ||
            data.date > today()
        ) {

            throw new Error(
                "Informe uma data de pagamento válida."
            );

        }

        const methods = [

            "Pix",
            "Dinheiro",
            "Débito",
            "Boleto",
            "Transferência",
            "Débito automático",
            "Outros"

        ];

        if (!methods.includes(data.method)) {
            throw new Error(
                "Selecione a forma de pagamento."
            );
        }

        assertActiveOccurrence(item);

        const changes = {

        amount: toCents(data.amount) / 100,

        status: "completed",

        date: data.date,

        paymentDate: data.date,

        paymentMethod: data.method,

        paymentNotes: String(data.notes || "")
            .trim()
            .slice(0, 300)

    };

        validateFinancialChange(transactionId, changes);

        const result = VeloraStorage.update("transactions", transactionId, changes);

        if (!result) {

            throw new Error(
                "Não foi possível confirmar o pagamento."
            );

        }

        return result;

    }

    // DESFAZER PAGAMENTO

    function undoPayment(transactionId) {

        const item = VeloraStorage.findById(
            "transactions",
            transactionId
        );

        if (
            !item ||
            item.source !== "account" ||
            item.status !== "completed"
        ) {

            throw new Error(
                "Pagamento não encontrado."
            );

        }

        assertActiveOccurrence(item);

        const changes = {

        status: "pending",

        amount: item.expectedAmount,

        date: item.dueDate,

        paymentDate: "",

        paymentMethod: "",

        paymentNotes: ""

    };

        validateFinancialChange(transactionId, changes);

        const result = VeloraStorage.update("transactions", transactionId, changes);

        if (!result) {

            throw new Error(
                "Não foi possível desfazer o pagamento."
            );

        }

        return result;

    }

    // EDITAR VALOR DE UMA CONTA PENDENTE

    function updateOccurrence(transactionId, amount) {

        const item = VeloraStorage.findById(
            "transactions",
            transactionId
        );

        if (
            !item ||
            item.source !== "account" ||
            item.status === "completed"
        ) {

            throw new Error(
                "Somente contas não pagas podem ser alteradas."
            );

        }

        if (!validAmount(amount)) {
            throw new Error("Informe um valor válido.");
        }

        const result = VeloraStorage.update(

            "transactions",

            transactionId,

            {

                amount: toCents(amount) / 100,

                expectedAmount: toCents(amount) / 100

            }

        );

        if (!result) {
            throw new Error("Erro ao atualizar conta.");
        }

        return result;

    }

    // HISTÓRICO DE PAGAMENTOS

    function getHistory() {

        return getTransactions()

            .filter(item =>

                item.source === "account" &&
                item.status === "completed"

            )

            .sort((a, b) =>

                b.paymentDate.localeCompare(
                    a.paymentDate
                ) ||

                b.updatedAt.localeCompare(
                    a.updatedAt
                )

            );

    }

    // PRÓXIMOS SETE DIAS

    function getUpcoming() {

        const start = today();

        const now = new Date();

        const limit = new Date(

            now.getFullYear(),

            now.getMonth(),

            now.getDate() + 7

        );

        const end = [

            limit.getFullYear(),

            String(limit.getMonth() + 1)
                .padStart(2, "0"),

            String(limit.getDate())
                .padStart(2, "0")

        ].join("-");

        generateMonth(

            now.getMonth() + 1,

            now.getFullYear()

        );

        if (
            limit.getMonth() !== now.getMonth() ||
            limit.getFullYear() !== now.getFullYear()
        ) {

            generateMonth(

                limit.getMonth() + 1,

                limit.getFullYear()

            );

        }

        return getTransactions()

            .filter(item =>

                item.source === "account" &&
                item.status === "pending" &&
                item.dueDate >= start &&
                item.dueDate <= end

            )

            .sort((a, b) =>

                a.dueDate.localeCompare(b.dueDate)

            );

    }


    // =========================================
    // GERENCIAMENTO AVANÇADO DE CONTAS
    // VELORA - ETAPA 11.5.2
    // =========================================

    function getPendingOccurrence(transactionId) {

        const item = VeloraStorage.findById(
            "transactions",
            transactionId
        );

        if (!item || item.source !== "account") {
            throw new Error("Conta não encontrada.");
        }

        if (item.status !== "pending") {
            throw new Error(
                "Somente contas não pagas podem ser alteradas."
            );
        }

        return item;
    }


    // EDITAR COBRANÇA DO MÊS

    function editOccurrence(transactionId, data) {

        const item = getPendingOccurrence(transactionId);

        const name = String(data.name || "").trim();

        if (!name || name.length > 100) {
            throw new Error("Informe um nome válido.");
        }

        if (!validAmount(data.amount)) {
            throw new Error("Informe um valor válido.");
        }

        if (!categories.includes(data.category)) {
            throw new Error("Selecione uma categoria.");
        }

        if (!validDate(data.dueDate)) {
            throw new Error("Informe um vencimento válido.");
        }

        if (data.dueDate.slice(0, 7) !== item.accountMonth) {
            throw new Error(
                "O vencimento deve permanecer no mesmo mês."
            );
        }

        const result = VeloraStorage.update(
            "transactions",
            transactionId,
            {
                description: name,
                amount: toCents(data.amount) / 100,
                expectedAmount: toCents(data.amount) / 100,
                category: data.category,
                date: data.dueDate,
                dueDate: data.dueDate,
                notes: String(data.notes || "")
                    .trim()
                    .slice(0, 500)
            }
        );

        if (!result) {
            throw new Error("Não foi possível editar a conta.");
        }

        return result;
    }


    // SALVAR ALTERAÇÕES DE CANCELAMENTO

    function saveCancellation(accounts, transactions) {

        const previousAccounts = getAccounts();

        if (!VeloraStorage.save("accounts", accounts)) {
            throw new Error("Não foi possível atualizar as contas.");
        }

        if (!VeloraStorage.save("transactions", transactions)) {

            const restored = VeloraStorage.save(
                "accounts",
                previousAccounts
            );

            if (!restored) {
                throw new Error(
                    "Falha ao restaurar os dados. Não faça novas alterações."
                );
            }

            throw new Error(
                "Não foi possível cancelar a cobrança."
            );
        }

        return true;
    }


    // CANCELAR SOMENTE UMA COBRANÇA

    function cancelOccurrence(transactionId) {

        const item = getPendingOccurrence(transactionId);

        const account = getAccount(item.accountId);

        if (!account) {
            throw new Error("Conta original não encontrada.");
        }

        const cancelledMonths = [
            ...new Set([
                ...(account.cancelledMonths || []),
                item.accountMonth
            ])
        ];

        const accounts = getAccounts().map(record => {

            if (record.id !== account.id) {
                return record;
            }

            return {
                ...record,
                cancelledMonths,
                active: account.type === "single"
                    ? false
                    : account.active,
                updatedAt: new Date().toISOString()
            };

        });

        const transactions = getTransactions().filter(
            record => record.id !== transactionId
        );

        return saveCancellation(accounts, transactions);
    }


    // ENCERRAR RECORRÊNCIA

    function endRecurrence(transactionId) {

        const item = getPendingOccurrence(transactionId);

        const account = getAccount(item.accountId);

        if (!account || account.type !== "recurring") {
            throw new Error("Conta recorrente não encontrada.");
        }

        const [year, month] = item.accountMonth
            .split("-")
            .map(Number);

        const previousMonth = new Date(
            year,
            month - 1,
            0
        );

        const endDate = [
            previousMonth.getFullYear(),
            String(previousMonth.getMonth() + 1)
                .padStart(2, "0"),
            String(previousMonth.getDate())
                .padStart(2, "0")
        ].join("-");

        const accounts = getAccounts().map(record => {

            if (record.id !== account.id) {
                return record;
            }

            const finalDate =
                record.endDate && record.endDate < endDate
                    ? record.endDate
                    : endDate;

            return {
                ...record,
                endDate: finalDate,
                updatedAt: new Date().toISOString()
            };

        });

        const transactions = getTransactions().filter(record => {

            if (record.accountId !== account.id) {
                return true;
            }

            // Preservar todos os pagamentos realizados.

            if (record.status === "completed") {
                return true;
            }

            // Preservar cobranças de meses anteriores.

            return record.accountMonth < item.accountMonth;

        });

        return saveCancellation(accounts, transactions);
    }


    // FUNÇÕES DISPONÍVEIS

    return {

        categories,

        today,

        currency,

        getAccounts,

        getAccount,

        createAccount,

        generateMonth,

        syncAccounts,

        getStatus,

        getSummary,

        payAccount,

        undoPayment,

        updateOccurrence,

        getHistory,

        getUpcoming,

        editOccurrence,

        cancelOccurrence,

        endRecurrence

    };

})();

console.log("VELORA - Accounts Engine atualizado 11.6.3");
