// =========================================
// VELORA - GESTÃO FINANCEIRA
// MOTOR FINANCEIRO DOS CARTÕES
// ETAPA 12.3.5
// =========================================

"use strict";

const VeloraCards = (() => {

    // =====================================
    // CONFIGURAÇÕES
    // =====================================

    const STORAGE_KEY = "cards";
    const MAX_INSTALLMENTS = 60;
    const MAX_AMOUNT_CENTS = 99999999900;

    const BRANDS = Object.freeze([
        "Mastercard",
        "Visa",
        "Elo",
        "American Express",
        "Hipercard",
        "Outros"
    ]);

    const COLORS = Object.freeze([
        "#392F2B",
        "#AD8B73",
        "#806F64",
        "#527A62",
        "#72548C",
        "#29465B",
        "#202124",
        "#B66C65"
    ]);

    const CATEGORIES = Object.freeze([
        "Alimentação",
        "Supermercado",
        "Moradia",
        "Transporte",
        "Combustível",
        "Saúde",
        "Educação",
        "Lazer",
        "Compras",
        "Vestuário",
        "Beleza",
        "Tecnologia",
        "Assinaturas",
        "Viagens",
        "Presentes",
        "Outros"
    ]);

    // =====================================
    // ARMAZENAMENTO
    // =====================================

    function ensureStorage() {

        if (typeof VeloraStorage === "undefined") {
            throw new Error(
                "Armazenamento indisponível."
            );
        }

        const methods = [
            "get",
            "save",
            "add",
            "update",
            "remove",
            "generateId"
        ];

        if (
            methods.some(method =>
                typeof VeloraStorage[method] !== "function"
            )
        ) {
            throw new Error(
                "Armazenamento incompatível."
            );
        }

    }

    function getCards() {

        ensureStorage();

        const cards = VeloraStorage.get(
            STORAGE_KEY,
            []
        );

        if (!Array.isArray(cards)) {
            throw new Error(
                "Dados dos cartões inválidos."
            );
        }

        return cards;

    }

    function getCard(id) {

        return getCards().find(
            card => card.id === id
        ) || null;

    }

    function requireCard(id) {

        const card = getCard(id);

        if (!card) {
            throw new Error(
                "Cartão não encontrado."
            );
        }

        return card;

    }

    // =====================================
    // VALORES MONETÁRIOS
    // =====================================

    function toCents(value) {

        if (
            typeof value !== "number" &&
            typeof value !== "string"
        ) {
            throw new Error(
                "Valor monetário inválido."
            );
        }

        const normalized = String(value)
            .trim()
            .replace(",", ".");

        if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
            throw new Error(
                "Informe um valor com até duas casas decimais."
            );
        }

        const [integer, decimal = ""] =
            normalized.split(".");

        const cents =
            Number(integer) * 100 +
            Number(decimal.padEnd(2, "0"));

        return validateCents(cents);

    }

    function validateCents(cents) {

        if (
            !Number.isSafeInteger(cents) ||
            cents < 0 ||
            cents > MAX_AMOUNT_CENTS
        ) {
            throw new Error(
                "Valor em centavos inválido."
            );
        }

        return cents;

    }

    function fromCents(cents) {

        validateCents(cents);

        return cents / 100;

    }

    function formatCurrency(cents) {

        if (!Number.isSafeInteger(cents)) {
            throw new Error(
                "Valor monetário inválido."
            );
        }

        return new Intl.NumberFormat(
            "pt-BR",
            {
                style: "currency",
                currency: "BRL"
            }
        ).format(cents / 100);

    }

    // =====================================
    // DATAS
    // =====================================

    function validateYearMonth(year, month) {

        if (
            !Number.isInteger(year) ||
            year < 1900 ||
            year > 9999 ||
            !Number.isInteger(month) ||
            month < 1 ||
            month > 12
        ) {
            throw new Error(
                "Mês ou ano inválido."
            );
        }

    }

    function validateDay(day) {

        if (
            !Number.isInteger(day) ||
            day < 1 ||
            day > 31
        ) {
            throw new Error(
                "O dia deve estar entre 1 e 31."
            );
        }

        return day;

    }

    function daysInMonth(year, month) {

        validateYearMonth(year, month);

        return new Date(
            year,
            month,
            0
        ).getDate();

    }

    function makeDate(year, month, day) {

        validateYearMonth(year, month);
        validateDay(day);

        const adjustedDay = Math.min(
            day,
            daysInMonth(year, month)
        );

        return (
            String(year).padStart(4, "0") +
            "-" +
            String(month).padStart(2, "0") +
            "-" +
            String(adjustedDay).padStart(2, "0")
        );

    }

    function isValidDate(value) {

        if (
            typeof value !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(value)
        ) {
            return false;
        }

        const [year, month, day] =
            value.split("-").map(Number);

        try {

            validateYearMonth(year, month);

            return day >= 1 &&
                day <= daysInMonth(year, month);

        } catch {

            return false;

        }

    }

    function parseDate(value) {

        if (!isValidDate(value)) {
            throw new Error("Data inválida.");
        }

        const [year, month, day] =
            value.split("-").map(Number);

        return { year, month, day };

    }

    function today() {

        const date = new Date();

        return makeDate(
            date.getFullYear(),
            date.getMonth() + 1,
            date.getDate()
        );

    }

    // =====================================
    // MANIPULAÇÃO DE MESES
    // =====================================

    function monthKey(year, month) {

        validateYearMonth(year, month);

        return (
            String(year).padStart(4, "0") +
            "-" +
            String(month).padStart(2, "0")
        );

    }

    function parseMonth(value) {

        if (
            typeof value !== "string" ||
            !/^\d{4}-\d{2}$/.test(value)
        ) {
            throw new Error(
                "Referência mensal inválida."
            );
        }

        const [year, month] =
            value.split("-").map(Number);

        validateYearMonth(year, month);

        return { year, month };

    }

    function addMonths(year, month, amount) {

        validateYearMonth(year, month);

        if (!Number.isSafeInteger(amount)) {
            throw new Error(
                "Quantidade de meses inválida."
            );
        }

        const index =
            year * 12 + month - 1 + amount;

        const newYear = Math.floor(index / 12);

        const newMonth =
            index - newYear * 12 + 1;

        validateYearMonth(newYear, newMonth);

        return {
            year: newYear,
            month: newMonth,
            key: monthKey(newYear, newMonth)
        };

    }

    function formatMonth(value) {

        const { year, month } =
            parseMonth(value);

        const formatted = new Date(
            year,
            month - 1,
            1
        ).toLocaleDateString(
            "pt-BR",
            {
                month: "long",
                year: "numeric"
            }
        );

        return formatted.charAt(0).toUpperCase() +
            formatted.slice(1);

    }

    // =====================================
    // CICLO DE FATURAMENTO
    // CORRIGIDO NA ETAPA 12.3.4
    // =====================================

    function getInvoiceDates(
        year,
        month,
        closingDay,
        dueDay
    ) {

        validateYearMonth(year, month);
        validateDay(closingDay);
        validateDay(dueDay);

        if (closingDay === dueDay) {
            throw new Error(
                "Fechamento e vencimento devem ser diferentes."
            );
        }

        const dueDate = makeDate(
            year,
            month,
            dueDay
        );

        let closingDate = makeDate(
            year,
            month,
            closingDay
        );

        if (closingDay > dueDay) {

            const previous = addMonths(
                year,
                month,
                -1
            );

            closingDate = makeDate(
                previous.year,
                previous.month,
                closingDay
            );

        } else if (closingDate >= dueDate) {

            const adjustedDueDay =
                parseDate(dueDate).day;

            closingDate = makeDate(
                year,
                month,
                adjustedDueDay - 1
            );

        }

        return {
            invoiceMonth: monthKey(year, month),
            closingDate,
            dueDate
        };

    }

    function getFirstInvoice(
        purchaseDate,
        closingDay,
        dueDay
    ) {

        const date = parseDate(purchaseDate);

        validateDay(closingDay);
        validateDay(dueDay);

        for (let offset = 0; offset <= 2; offset++) {

            const reference = addMonths(
                date.year,
                date.month,
                offset
            );

            const invoice = getInvoiceDates(
                reference.year,
                reference.month,
                closingDay,
                dueDay
            );

            if (purchaseDate < invoice.closingDate) {
                return invoice;
            }

        }

        throw new Error(
            "Não foi possível calcular a primeira fatura."
        );

    }

    // =====================================
    // DISTRIBUIÇÃO DE PARCELAS
    // =====================================

    function splitInstallments(
        amountCents,
        installments
    ) {

        validateCents(amountCents);

        if (amountCents <= 0) {
            throw new Error(
                "O valor deve ser maior que zero."
            );
        }

        if (
            !Number.isInteger(installments) ||
            installments < 1 ||
            installments > MAX_INSTALLMENTS
        ) {
            throw new Error(
                "Quantidade de parcelas inválida."
            );
        }

        if (amountCents < installments) {
            throw new Error(
                "Valor insuficiente para essa quantidade de parcelas."
            );
        }

        const base = Math.floor(
            amountCents / installments
        );

        const remainder =
            amountCents % installments;

        return Array.from(
            { length: installments },
            (_, index) =>
                base + (index < remainder ? 1 : 0)
        );

    }

    function buildInstallments(
        amountCents,
        installments,
        purchaseDate,
        closingDay,
        dueDay
    ) {

        const values = splitInstallments(
            amountCents,
            installments
        );

        const firstInvoice = getFirstInvoice(
            purchaseDate,
            closingDay,
            dueDay
        );

        const firstMonth = parseMonth(
            firstInvoice.invoiceMonth
        );

        return values.map((amount, index) => {

            const reference = addMonths(
                firstMonth.year,
                firstMonth.month,
                index
            );

            const invoice = getInvoiceDates(
                reference.year,
                reference.month,
                closingDay,
                dueDay
            );

            return {
                number: index + 1,
                totalInstallments: installments,
                amountCents: amount,
                invoiceMonth: invoice.invoiceMonth,
                closingDate: invoice.closingDate,
                dueDate: invoice.dueDate,
                status: "pending"
            };

        });

    }

    // =====================================
    // VALIDAÇÃO DE TEXTOS
    // =====================================

    function cleanText(
        value,
        max,
        required = false
    ) {

        if (typeof value !== "string") {
            throw new Error("Texto inválido.");
        }

        const text = value.trim();

        if (
            text.length > max ||
            (required && !text)
        ) {
            throw new Error(
                "Confira os campos de texto."
            );
        }

        return text;

    }

    // =====================================
    // VALIDAÇÃO DOS CARTÕES
    // =====================================

    function normalizeCard(data) {

        const name = cleanText(
            data.name, 60, true
        );

        const holder = cleanText(
            data.holder ?? "", 60
        );

        const lastDigits = cleanText(
            data.lastDigits ?? "", 4
        );

        if (
            lastDigits &&
            !/^\d{4}$/.test(lastDigits)
        ) {
            throw new Error(
                "Informe somente os últimos quatro dígitos."
            );
        }

        if (!BRANDS.includes(data.brand)) {
            throw new Error("Bandeira inválida.");
        }

        const color = data.color ?? COLORS[0];

        if (!COLORS.includes(color)) {
            throw new Error("Cor inválida.");
        }

        const limitCents = validateCents(
            data.limitCents
        );

        if (!limitCents) {
            throw new Error(
                "O limite deve ser maior que zero."
            );
        }

        const closingDay = validateDay(
            data.closingDay
        );

        const dueDay = validateDay(
            data.dueDay
        );

        if (closingDay === dueDay) {
            throw new Error(
                "Fechamento e vencimento devem ser diferentes."
            );
        }

        return {
            name,
            holder,
            lastDigits,
            brand: data.brand,
            color,
            limitCents,
            closingDay,
            dueDay,
            notes: cleanText(
                data.notes ?? "", 300
            )
        };

    }

    // =====================================
    // CALCULAR LIMITES
    // =====================================

    function calculateLimits(card) {

        const limitCents = validateCents(
            card.limitCents
        );

        if (!Array.isArray(card.purchases)) {
            throw new Error(
                "Histórico de compras inválido."
            );
        }

        let usedCents = 0;

        for (const purchase of card.purchases) {

            if (!Array.isArray(purchase.installments)) {
                throw new Error(
                    "Parcelas inválidas."
                );
            }

            for (const part of purchase.installments) {

                validateCents(part.amountCents);

                if (
                    ![
                        "pending",
                        "completed",
                        "cancelled"
                    ].includes(part.status)
                ) {
                    throw new Error(
                        "Situação de parcela inválida."
                    );
                }

                if (part.status === "pending") {
                    usedCents += part.amountCents;
                }

            }

        }

        if (!Number.isSafeInteger(usedCents)) {
            throw new Error(
                "Limite comprometido inválido."
            );
        }

        return {
            limitCents,
            usedCents,
            availableCents: limitCents - usedCents,
            usagePercent: limitCents
                ? usedCents / limitCents * 100
                : 0
        };

    }

    function getCardLimits(id) {

        return calculateLimits(
            requireCard(id)
        );

    }

    function getWalletSummary() {

        const cards = getCards();

        const totals = {
            count: cards.length,
            limitCents: 0,
            usedCents: 0,
            availableCents: 0
        };

        for (const card of cards) {

            const limits = calculateLimits(card);

            for (const key of [
                "limitCents",
                "usedCents",
                "availableCents"
            ]) {

                totals[key] += limits[key];

                if (!Number.isSafeInteger(totals[key])) {
                    throw new Error(
                        "Total da carteira inválido."
                    );
                }

            }

        }

        return {
            ...totals,
            usagePercent: totals.limitCents
                ? totals.usedCents /
                totals.limitCents * 100
                : 0
        };

    }

    // =====================================
    // CADASTRAR CARTÃO
    // =====================================

    function createCard(data) {

        ensureStorage();

        const normalized = normalizeCard(data);

        getCards();

        const card = VeloraStorage.add(
            STORAGE_KEY,
            {
                ...normalized,
                purchases: [],
                payments: []
            }
        );

        if (!card) {
            throw new Error(
                "Não foi possível salvar o cartão."
            );
        }

        return card;

    }

    // =====================================
    // EDITAR CARTÃO
    // =====================================

    function updateCard(id, changes) {

        const card = requireCard(id);

        const normalized = normalizeCard({
            ...card,
            ...changes
        });

        const limits = calculateLimits(card);

        if (normalized.limitCents < limits.usedCents) {
            throw new Error(
                "O limite não pode ser menor que o valor comprometido."
            );
        }

        // Proteção das datas das faturas existentes.

        if (
            !Array.isArray(card.purchases) ||
            !Array.isArray(card.payments)
        ) {
            throw new Error(
                "Histórico financeiro inválido."
            );
        }

        const hasHistory =
            card.purchases.length > 0 ||
            card.payments.length > 0;

        const cycleChanged =
            normalized.closingDay !== card.closingDay ||
            normalized.dueDay !== card.dueDay;

        if (hasHistory && cycleChanged) {
            throw new Error(
                "Não é possível alterar o ciclo de faturamento de um cartão com histórico financeiro."
            );
        }

        const updated = VeloraStorage.update(
            STORAGE_KEY,
            id,
            normalized
        );

        if (!updated) {
            throw new Error(
                "Não foi possível atualizar o cartão."
            );
        }

        return updated;

    }

    // =====================================
    // EXCLUIR CARTÃO
    // =====================================

    function deleteCard(id) {

        const card = requireCard(id);

        if (
            !Array.isArray(card.purchases) ||
            !Array.isArray(card.payments) ||
            card.purchases.length ||
            card.payments.length
        ) {
            throw new Error(
                "Não é possível excluir um cartão com histórico financeiro."
            );
        }

        if (!VeloraStorage.remove(STORAGE_KEY, id)) {
            throw new Error(
                "Não foi possível excluir o cartão."
            );
        }

        return true;

    }

    // =====================================
    // MOTOR DE COMPRAS
    // =====================================

    function normalizePurchase(data) {

        const description = cleanText(
            data.description,
            100,
            true
        );

        const amountCents = validateCents(
            data.amountCents
        );

        if (amountCents <= 0) {
            throw new Error(
                "O valor da compra deve ser maior que zero."
            );
        }

        if (!isValidDate(data.date)) {
            throw new Error(
                "Data da compra inválida."
            );
        }

        if (data.date > today()) {
            throw new Error(
                "A compra não pode possuir uma data futura."
            );
        }

        if (!CATEGORIES.includes(data.category)) {
            throw new Error(
                "Categoria inválida."
            );
        }

        const type = data.type ?? "single";

        if (!["single", "installment"].includes(type)) {
            throw new Error(
                "Tipo de compra inválido."
            );
        }

        const installmentCount =
            type === "single"
                ? 1
                : data.installmentCount;

        if (
            type === "installment" &&
            (
                !Number.isInteger(installmentCount) ||
                installmentCount < 2 ||
                installmentCount > MAX_INSTALLMENTS
            )
        ) {
            throw new Error(
                "Informe entre 2 e 60 parcelas."
            );
        }

        splitInstallments(
            amountCents,
            installmentCount
        );

        return {
            description,
            amountCents,
            date: data.date,
            category: data.category,
            type,
            installmentCount,
            notes: cleanText(
                data.notes ?? "",
                300
            )
        };

    }

    // =====================================
    // RECUPERAR COMPRAS
    // =====================================

    function getPurchases(cardId = null) {

        const cards = cardId === null
            ? getCards()
            : [requireCard(cardId)];

        return cards.flatMap(card => {

            if (!Array.isArray(card.purchases)) {
                throw new Error(
                    "Histórico de compras inválido."
                );
            }

            return card.purchases.map(purchase => ({
                ...purchase,
                cardId: card.id,
                cardName: card.name
            }));

        });

    }

    function getPurchase(id) {

        return getPurchases().find(
            purchase => purchase.id === id
        ) || null;

    }

    function requirePurchase(id) {

        const purchase = getPurchase(id);

        if (!purchase) {
            throw new Error(
                "Compra não encontrada."
            );
        }

        return purchase;

    }

    // =====================================
    // SALVAR COMPRAS
    // =====================================

    function savePurchases(cardId, purchases) {

        if (!Array.isArray(purchases)) {
            throw new Error(
                "Histórico de compras inválido."
            );
        }

        const updated = VeloraStorage.update(
            STORAGE_KEY,
            cardId,
            { purchases }
        );

        if (!updated) {
            throw new Error(
                "Não foi possível salvar as compras."
            );
        }

        return updated;

    }

    // =====================================
    // PROTEGER FATURAS PAGAS
    // =====================================

    
function assertUnpaidInvoices(card, installments) {

    if (!Array.isArray(card.payments)) {
        throw new Error(
            "Histórico de pagamentos inválido."
        );
    }

    const paidMonths = new Set(
        card.payments
            .filter(payment =>
                payment.status !== "reversed"
            )
            .map(payment =>
                payment.invoiceMonth
            )
    );

    if (
        installments.some(part =>
            paidMonths.has(part.invoiceMonth)
        )
    ) {
        throw new Error(
            "A compra não pode alterar uma fatura já paga."
        );
    }

}


    // =====================================
    // GERAR PARCELAS COM IDENTIFICADORES
    // =====================================

    function generatePurchaseInstallments(
        card,
        data
    ) {

        const installments = buildInstallments(
            data.amountCents,
            data.installmentCount,
            data.date,
            card.closingDay,
            card.dueDay
        );

        assertUnpaidInvoices(
            card,
            installments
        );

        return installments.map(part => ({
            ...part,
            id: VeloraStorage.generateId()
        }));

    }

    // =====================================
    // SIMULAR COMPRA
    // =====================================

    function previewPurchase(cardId, data) {

        const card = requireCard(cardId);

        const normalized = normalizePurchase(data);

        const limits = calculateLimits(card);

        const installments = buildInstallments(
            normalized.amountCents,
            normalized.installmentCount,
            normalized.date,
            card.closingDay,
            card.dueDay
        );

        assertUnpaidInvoices(card, installments);

        return {
            ...normalized,
            cardId,
            installments,

            firstInvoice:
                installments[0].invoiceMonth,

            lastInvoice:
                installments[
                    installments.length - 1
                ].invoiceMonth,

            availableBefore:
                limits.availableCents,

            availableAfter:
                limits.availableCents -
                normalized.amountCents,

            allowed:
                normalized.amountCents <=
                limits.availableCents
        };

    }

    // =====================================
    // CADASTRAR COMPRA
    // =====================================

    function createPurchase(cardId, data) {

        const card = requireCard(cardId);

        const normalized = normalizePurchase(data);

        const limits = calculateLimits(card);

        if (
            normalized.amountCents >
            limits.availableCents
        ) {
            throw new Error(
                "Limite insuficiente para realizar esta compra."
            );
        }

        const installments =
            generatePurchaseInstallments(
                card,
                normalized
            );

        const timestamp =
            new Date().toISOString();

        const purchase = {
            ...normalized,
            id: VeloraStorage.generateId(),
            cardId,
            installments,
            status: "active",
            createdAt: timestamp,
            updatedAt: timestamp
        };

        savePurchases(
            cardId,
            [...card.purchases, purchase]
        );

        return purchase;

    }

    // =====================================
    // PROTEGER COMPRAS
    // =====================================

    function assertEditablePurchase(purchase) {

        if (purchase.status !== "active") {
            throw new Error(
                "Esta compra não está ativa."
            );
        }

        if (
            !Array.isArray(purchase.installments) ||
            !purchase.installments.length
        ) {
            throw new Error(
                "Parcelas inválidas."
            );
        }

        if (
            purchase.installments.some(
                part => part.status !== "pending"
            )
        ) {
            throw new Error(
                "Compras com parcelas pagas ou canceladas não podem ser alteradas."
            );
        }

        if (
            purchase.installments.some(
                part =>
                    !isValidDate(part.closingDate) ||
                    part.closingDate <= today()
            )
        ) {
            throw new Error(
                "A compra possui parcelas em faturas fechadas."
            );
        }

    }

    function canEditPurchase(id) {

        try {

            const purchase = requirePurchase(id);

            assertEditablePurchase(purchase);

            const card = requireCard(purchase.cardId);

            assertUnpaidInvoices(
                card,
                purchase.installments
            );

            return {
                allowed: true,
                message: ""
            };

        } catch (error) {

            return {
                allowed: false,
                message: error.message
            };

        }

    }

    // =====================================
    // EDITAR COMPRA
    // =====================================

    function updatePurchase(id, changes) {

        const purchase = requirePurchase(id);

        assertEditablePurchase(purchase);

        const card = requireCard(purchase.cardId);

        assertUnpaidInvoices(
            card,
            purchase.installments
        );

        if (
            changes.cardId !== undefined &&
            changes.cardId !== card.id
        ) {
            throw new Error(
                "Não é possível transferir uma compra para outro cartão."
            );
        }

        const normalized = normalizePurchase({
            ...purchase,
            ...changes
        });

        const limits = calculateLimits(card);

        const availableForEdit =
            limits.availableCents +
            purchase.amountCents;

        if (
            normalized.amountCents >
            availableForEdit
        ) {
            throw new Error(
                "Limite insuficiente para alterar esta compra."
            );
        }

        const scheduleChanged =
            normalized.amountCents !== purchase.amountCents ||
            normalized.date !== purchase.date ||
            normalized.installmentCount !==
            purchase.installmentCount;

        const installments = scheduleChanged
            ? generatePurchaseInstallments(
                card,
                normalized
            )
            : purchase.installments;

        if (
            installments.some(
                part => part.closingDate <= today()
            )
        ) {
            throw new Error(
                "A alteração não pode gerar parcelas em faturas fechadas."
            );
        }

        const updated = {
            ...purchase,
            ...normalized,
            installments,
            updatedAt: new Date().toISOString()
        };

        delete updated.cardName;

        const purchases = card.purchases.map(item =>
            item.id === id
                ? updated
                : item
        );

        savePurchases(
            card.id,
            purchases
        );

        return updated;

    }

    // =====================================
    // CANCELAR COMPRA
    // =====================================

    function cancelPurchase(id) {

        const purchase = requirePurchase(id);

        assertEditablePurchase(purchase);

        const card = requireCard(purchase.cardId);

        assertUnpaidInvoices(
            card,
            purchase.installments
        );

        const timestamp =
            new Date().toISOString();

        const cancelled = {
            ...purchase,
            status: "cancelled",
            cancelledAt: timestamp,
            updatedAt: timestamp,

            installments:
                purchase.installments.map(part => ({
                    ...part,
                    status: "cancelled",
                    cancelledAt: timestamp
                }))
        };

        delete cancelled.cardName;

        const purchases = card.purchases.map(item =>
            item.id === id
                ? cancelled
                : item
        );

        savePurchases(
            card.id,
            purchases
        );

        return cancelled;

    }

    // =====================================
    // RECUPERAR PARCELAS
    // =====================================

    function getInstallments(
        cardId = null,
        includeCancelled = false
    ) {

        return getPurchases(cardId).flatMap(
            purchase => {

                if (!Array.isArray(purchase.installments)) {
                    throw new Error(
                        "Parcelas inválidas."
                    );
                }

                return purchase.installments
                    .filter(part =>
                        includeCancelled ||
                        part.status !== "cancelled"
                    )
                    .map(part => ({
                        ...part,
                        purchaseId: purchase.id,
                        cardId: purchase.cardId,
                        cardName: purchase.cardName,
                        description: purchase.description,
                        category: purchase.category,
                        purchaseDate: purchase.date,
                        purchaseType: purchase.type
                    }));

            }
        );

    }

    // =====================================
    // PARCELAS DE UM MÊS
    // =====================================

    function getMonthlyInstallments(
        month,
        year,
        cardId = null
    ) {

        const key = monthKey(year, month);

        return getInstallments(cardId).filter(
            part => part.invoiceMonth === key
        );

    }

    // =====================================
    // RESUMO DAS COMPRAS
    // =====================================

    function getPurchaseSummary(cardId = null) {

        const purchases = getPurchases(cardId);

        const installments = getInstallments(
            cardId
        );

        const active = purchases.filter(
            purchase => purchase.status === "active"
        );

        const cancelled = purchases.filter(
            purchase => purchase.status === "cancelled"
        );

        const pending = installments.filter(
            part => part.status === "pending"
        );

        const completed = installments.filter(
            part => part.status === "completed"
        );

        function sum(items) {

            const total = items.reduce(
                (value, item) =>
                    value + validateCents(item.amountCents),
                0
            );

            if (!Number.isSafeInteger(total)) {
                throw new Error(
                    "Total financeiro inválido."
                );
            }

            return total;

        }

        return {
            purchaseCount: active.length,
            cancelledCount: cancelled.length,
            installmentCount: installments.length,
            pendingCount: pending.length,
            completedCount: completed.length,
            totalCents: sum(active),
            pendingCents: sum(pending),
            completedCents: sum(completed)
        };

    }

    // =====================================
    // MOTOR DE FATURAS
    // ETAPA 12.3.4
    // =====================================

    function sumInvoiceAmounts(items) {

        const total = items.reduce(
            (sum, item) =>
                sum + validateCents(item.amountCents),
            0
        );

        if (!Number.isSafeInteger(total)) {
            throw new Error(
                "Total financeiro inválido."
            );
        }

        return total;

    }

    // =====================================
    // SITUAÇÃO DA FATURA
    // =====================================

    function getInvoiceStatus(
        invoice,
        referenceDate = today()
    ) {

        if (!isValidDate(referenceDate)) {
            throw new Error(
                "Data de referência inválida."
            );
        }

        if (
            invoice.totalCents > 0 &&
            invoice.pendingCents === 0
        ) {
            return "paid";
        }

        if (referenceDate > invoice.dueDate) {
            return "overdue";
        }

        if (referenceDate >= invoice.closingDate) {
            return "closed";
        }

        if (referenceDate < invoice.openingDate) {
            return "future";
        }

        return "open";

    }

    // =====================================
    // GERAR FATURAS AUTOMATICAMENTE
    // =====================================

    function getInvoices(
        cardId = null,
        referenceDate = today()
    ) {

        if (!isValidDate(referenceDate)) {
            throw new Error(
                "Data de referência inválida."
            );
        }

        const cards = cardId === null
            ? getCards()
            : [requireCard(cardId)];

        const result = [];

        for (const card of cards) {

            const groups = new Map();

            for (const part of getInstallments(card.id)) {

                parseMonth(part.invoiceMonth);

                if (
                    !isValidDate(part.closingDate) ||
                    !isValidDate(part.dueDate) ||
                    part.closingDate >= part.dueDate ||
                    !["pending", "completed"].includes(
                        part.status
                    )
                ) {
                    throw new Error(
                        "Parcela com dados de faturamento inválidos."
                    );
                }

                if (!groups.has(part.invoiceMonth)) {

                    groups.set(
                        part.invoiceMonth,
                        []
                    );

                }

                groups.get(
                    part.invoiceMonth
                ).push(part);

            }

            for (const [key, items] of groups) {

                const { year, month } =
                    parseMonth(key);

                const previous = addMonths(
                    year,
                    month,
                    -1
                );

                const previousItems =
                    groups.get(previous.key);

                const openingDate = previousItems

                    ? previousItems
                        .map(p => p.closingDate)
                        .sort()[0]

                    : getInvoiceDates(
                        previous.year,
                        previous.month,
                        card.closingDay,
                        card.dueDay
                    ).closingDate;

                // Preservar as datas armazenadas.

                const closingDate = items
                    .map(p => p.closingDate)
                    .sort()[0];

                const dueDate = items
                    .map(p => p.dueDate)
                    .sort()[0];

                const dateConflict = items.some(
                    p =>
                        p.closingDate !== closingDate ||
                        p.dueDate !== dueDate
                ) || openingDate >= closingDate;

                const invoice = {

                    id: card.id + ":" + key,

                    cardId: card.id,

                    cardName: card.name,

                    invoiceMonth: key,

                    openingDate,

                    closingDate,

                    dueDate,

                    dateConflict,

                    totalCents:
                        sumInvoiceAmounts(items),

                    pendingCents:
                        sumInvoiceAmounts(
                            items.filter(
                                p => p.status === "pending"
                            )
                        ),

                    paidCents:
                        sumInvoiceAmounts(
                            items.filter(
                                p => p.status === "completed"
                            )
                        ),

                    installmentCount:
                        items.length,

                    items

                };

                invoice.status = getInvoiceStatus(
                    invoice,
                    referenceDate
                );

                result.push(invoice);

            }

        }

        return result.sort(
            (a, b) =>
                a.invoiceMonth.localeCompare(
                    b.invoiceMonth
                ) ||
                a.cardId.localeCompare(
                    b.cardId
                )
        );

    }

    // =====================================
    // CONSULTAR FATURA
    // =====================================

    function getInvoice(
        id,
        referenceDate = today()
    ) {

        return getInvoices(
            null,
            referenceDate
        ).find(
            item => item.id === id
        ) || null;

    }

    // =====================================
    // DETALHES DA FATURA
    // =====================================

    function getInvoiceDetails(
        id,
        referenceDate = today()
    ) {

        return getInvoice(
            id,
            referenceDate
        );

    }

    // =====================================
    // FATURAS MENSAIS
    // =====================================

    function getMonthlyInvoices(
        month,
        year,
        cardId = null,
        referenceDate = today()
    ) {

        const key = monthKey(year, month);

        return getInvoices(
            cardId,
            referenceDate
        ).filter(
            item => item.invoiceMonth === key
        );

    }

    // =====================================
    // PARCELAS FUTURAS
    // =====================================

    function getFutureInstallments(
        month,
        year,
        cardId = null
    ) {

        const key = monthKey(year, month);

        return getInstallments(cardId).filter(
            part =>
                part.status === "pending" &&
                part.invoiceMonth > key
        );

    }

    // =====================================
    // RESUMO MENSAL DAS FATURAS
    // =====================================

    function getMonthlyInvoiceSummary(
        month,
        year,
        cardId = null,
        referenceDate = today()
    ) {

        const invoices = getMonthlyInvoices(
            month,
            year,
            cardId,
            referenceDate
        );

        const future = getFutureInstallments(
            month,
            year,
            cardId
        );

        const summary = {

            count: invoices.length,

            totalCents: 0,

            pendingCents: 0,

            paidCents: 0,

            openCount: 0,

            closedCount: 0,

            overdueCount: 0,

            paidCount: 0,

            futureCount: 0,

            futureInstallmentCount:
                future.length,

            futureCents:
                sumInvoiceAmounts(future)

        };

        for (const invoice of invoices) {

            for (const key of [
                "totalCents",
                "pendingCents",
                "paidCents"
            ]) {

                summary[key] += invoice[key];

                if (
                    !Number.isSafeInteger(
                        summary[key]
                    )
                ) {
                    throw new Error(
                        "Total financeiro inválido."
                    );
                }

            }

            summary[
                invoice.status + "Count"
            ]++;

        }

        return summary;

    }

    // =====================================
    // HISTÓRICO DE PAGAMENTOS
    // =====================================

    function getPaymentHistory(cardId = null) {

        const cards = cardId === null
            ? getCards()
            : [requireCard(cardId)];

        return cards.flatMap(card => {

            if (!Array.isArray(card.payments)) {
                throw new Error(
                    "Histórico de pagamentos inválido."
                );
            }

            return card.payments.map(payment => ({
                ...payment,
                cardId: card.id,
                cardName: card.name
            }));

        }).sort(
            (a, b) => String(
                b.date ||
                b.paymentDate ||
                ""
            ).localeCompare(
                String(
                    a.date ||
                    a.paymentDate ||
                    ""
                )
            )
        );

    }


// =====================================
// MOTOR DE PAGAMENTOS
// ETAPA 12.3.5
// =====================================

const PAYMENT_METHODS = Object.freeze([
    "Pix",
    "Boleto",
    "Débito automático",
    "Transferência",
    "Outros"
]);

// =====================================
// LOCALIZAR FATURA
// =====================================

function requireInvoice(id) {

    const invoice = getInvoice(id);

    if (!invoice) {
        throw new Error("Fatura não encontrada.");
    }

    return invoice;

}

// =====================================
// VALIDAR PAGAMENTO
// =====================================

function validateInvoicePayment(invoiceId, data) {

    const invoice = requireInvoice(invoiceId);

    const card = requireCard(invoice.cardId);

    if (invoice.dateConflict) {
        throw new Error(
            "A fatura possui datas inconsistentes."
        );
    }

    if (!Array.isArray(card.payments)) {
        throw new Error(
            "Histórico de pagamentos inválido."
        );
    }

    if (
        invoice.status === "paid" ||
        invoice.pendingCents <= 0
    ) {
        throw new Error(
            "Esta fatura já está paga."
        );
    }

    if (
        card.payments.some(payment =>
            payment.invoiceMonth === invoice.invoiceMonth &&
            payment.status !== "reversed"
        )
    ) {
        throw new Error(
            "Já existe um pagamento para esta fatura."
        );
    }

    if (
        invoice.status !== "closed" &&
        invoice.status !== "overdue"
    ) {
        throw new Error(
            "Somente faturas fechadas ou vencidas podem ser pagas."
        );
    }

    const amountCents = validateCents(
        data.amountCents
    );

    if (
        amountCents <= 0 ||
        amountCents !== invoice.pendingCents ||
        invoice.paidCents !== 0
    ) {
        throw new Error(
            "Informe o valor integral da fatura."
        );
    }

    if (!isValidDate(data.date)) {
        throw new Error(
            "Data do pagamento inválida."
        );
    }

    if (data.date > today()) {
        throw new Error(
            "O pagamento não pode ter uma data futura."
        );
    }

    if (data.date < invoice.closingDate) {
        throw new Error(
            "O pagamento não pode ser anterior ao fechamento."
        );
    }

    if (!PAYMENT_METHODS.includes(data.method)) {
        throw new Error(
            "Forma de pagamento inválida."
        );
    }

    return {
        invoice,
        card,
        amountCents,
        date: data.date,
        method: data.method,
        notes: cleanText(data.notes ?? "", 300)
    };

}

// =====================================
// SIMULAR PAGAMENTO
// =====================================

function previewInvoicePayment(invoiceId, data) {

    const validated = validateInvoicePayment(
        invoiceId,
        data
    );

    const limits = calculateLimits(
        validated.card
    );

    return {
        invoiceId,
        cardId: validated.card.id,
        amountCents: validated.amountCents,
        availableBefore: limits.availableCents,
        availableAfter:
            limits.availableCents +
            validated.amountCents,
        usedBefore: limits.usedCents,
        usedAfter:
            limits.usedCents -
            validated.amountCents,
        allowed: true
    };

}

// =====================================
// SALVAR ESTADO FINANCEIRO DO CARTÃO
// =====================================

function saveCardFinancialState(
    cardId,
    purchases,
    payments
) {

    const updated = VeloraStorage.update(
        STORAGE_KEY,
        cardId,
        {
            purchases,
            payments
        }
    );

    if (!updated) {
        throw new Error(
            "Não foi possível salvar o pagamento."
        );
    }

    return updated;

}

// =====================================
// REGISTRAR PAGAMENTO
// =====================================

function payInvoice(invoiceId, data) {

    const validated = validateInvoicePayment(
        invoiceId,
        data
    );

    const {
        invoice,
        card,
        amountCents,
        date,
        method,
        notes
    } = validated;

    const timestamp = new Date().toISOString();

    const paymentId = VeloraStorage.generateId();

    const installmentIds = invoice.items.map(
        part => part.id
    );

    const ids = new Set(installmentIds);

    if (
        ids.size !== installmentIds.length ||
        installmentIds.some(id =>
            typeof id !== "string" || !id
        )
    ) {
        throw new Error(
            "Identificadores de parcelas inválidos."
        );
    }

    let updatedCount = 0;

    let updatedAmount = 0;

    const purchases = card.purchases.map(
        purchase => {

            const installments =
                purchase.installments.map(part => {

                    if (!ids.has(part.id)) {
                        return part;
                    }

                    if (
                        part.status !== "pending" ||
                        part.invoiceMonth !==
                            invoice.invoiceMonth
                    ) {
                        throw new Error(
                            "Parcela incompatível com a fatura."
                        );
                    }

                    updatedCount++;

                    updatedAmount += part.amountCents;

                    return {
                        ...part,
                        status: "completed",
                        paymentId,
                        paidAt: timestamp,
                        paymentDate: date
                    };

                });

            return {
                ...purchase,
                installments
            };

        }
    );

    if (
        updatedCount !== ids.size ||
        updatedAmount !== amountCents
    ) {
        throw new Error(
            "Não foi possível confirmar todas as parcelas."
        );
    }

    const payment = {
        id: paymentId,
        invoiceId,
        invoiceMonth: invoice.invoiceMonth,
        cardId: card.id,
        amountCents,
        date,
        method,
        notes,
        installmentIds,
        status: "completed",
        createdAt: timestamp,
        updatedAt: timestamp
    };

    saveCardFinancialState(
        card.id,
        purchases,
        [...card.payments, payment]
    );

    return payment;

}

// =====================================
// CONSULTAR PAGAMENTO
// =====================================

function getPayment(id) {

    return getPaymentHistory().find(
        payment => payment.id === id
    ) || null;

}

function requirePayment(id) {

    const payment = getPayment(id);

    if (!payment) {
        throw new Error(
            "Pagamento não encontrado."
        );
    }

    return payment;

}

// =====================================
// VALIDAR ESTORNO
// =====================================

function validatePaymentReversal(paymentId) {

    const payment = requirePayment(paymentId);

    if (payment.status !== "completed") {
        throw new Error(
            "Este pagamento não está ativo."
        );
    }

    const card = requireCard(payment.cardId);

    const limits = calculateLimits(card);

    const invoice = requireInvoice(
        payment.invoiceId
    );

    if (
        invoice.status !== "paid" ||
        invoice.dateConflict ||
        invoice.paidCents !== payment.amountCents
    ) {
        throw new Error(
            "Os dados da fatura não permitem o estorno."
        );
    }

    if (
        !Array.isArray(payment.installmentIds) ||
        !payment.installmentIds.length
    ) {
        throw new Error(
            "Histórico de parcelas inválido."
        );
    }

    const ids = new Set(
        payment.installmentIds
    );

    if (
        ids.size !== payment.installmentIds.length ||
        ids.size !== invoice.items.length ||
        invoice.items.some(part =>
            !ids.has(part.id) ||
            part.paymentId !== paymentId ||
            part.status !== "completed"
        )
    ) {
        throw new Error(
            "As parcelas não correspondem ao pagamento."
        );
    }

    if (
        limits.usedCents + payment.amountCents >
        limits.limitCents
    ) {
        throw new Error(
            "O limite disponível é insuficiente para estornar este pagamento."
        );
    }

    return {
        payment,
        card,
        invoice,
        limits
    };

}

// =====================================
// VERIFICAR SE PODE ESTORNAR
// =====================================

function canReversePayment(paymentId) {

    try {

        validatePaymentReversal(paymentId);

        return {
            allowed: true,
            message: ""
        };

    } catch (error) {

        return {
            allowed: false,
            message: error.message
        };

    }

}

// =====================================
// SIMULAR ESTORNO
// =====================================

function previewPaymentReversal(paymentId) {

    const {
        payment,
        limits
    } = validatePaymentReversal(paymentId);

    return {
        paymentId,
        amountCents: payment.amountCents,
        availableBefore: limits.availableCents,
        availableAfter:
            limits.availableCents -
            payment.amountCents,
        usedBefore: limits.usedCents,
        usedAfter:
            limits.usedCents +
            payment.amountCents,
        allowed: true
    };

}

// =====================================
// ESTORNAR PAGAMENTO
// =====================================

function reversePayment(
    paymentId,
    reason = ""
) {

    const {
        payment,
        card
    } = validatePaymentReversal(paymentId);

    const reversalReason = cleanText(
        reason,
        300
    );

    const timestamp = new Date().toISOString();

    const ids = new Set(
        payment.installmentIds
    );

    let restoredCount = 0;

    let restoredAmount = 0;

    const purchases = card.purchases.map(
        purchase => {

            const installments =
                purchase.installments.map(part => {

                    if (!ids.has(part.id)) {
                        return part;
                    }

                    if (
                        part.paymentId !== paymentId ||
                        part.status !== "completed"
                    ) {
                        throw new Error(
                            "Parcela incompatível com o estorno."
                        );
                    }

                    const restored = {
                        ...part,
                        status: "pending"
                    };

                    delete restored.paymentId;
                    delete restored.paidAt;
                    delete restored.paymentDate;

                    restoredCount++;

                    restoredAmount += part.amountCents;

                    return restored;

                });

            return {
                ...purchase,
                installments
            };

        }
    );

    if (
        restoredCount !== ids.size ||
        restoredAmount !== payment.amountCents
    ) {
        throw new Error(
            "Não foi possível restaurar todas as parcelas."
        );
    }

    const reversed = {
        ...payment,
        status: "reversed",
        reversedAt: timestamp,
        reversalReason,
        updatedAt: timestamp
    };

    const payments = card.payments.map(item =>
        item.id === paymentId
            ? reversed
            : item
    );

    saveCardFinancialState(
        card.id,
        purchases,
        payments
    );

    return reversed;

}

// =====================================
// RESUMO DOS PAGAMENTOS
// =====================================

function getPaymentSummary(cardId = null) {

    const payments = getPaymentHistory(cardId);

    const completed = payments.filter(
        payment => payment.status === "completed"
    );

    const reversed = payments.filter(
        payment => payment.status === "reversed"
    );

    return {
        count: payments.length,
        completedCount: completed.length,
        reversedCount: reversed.length,
        paidCents: sumInvoiceAmounts(completed),
        reversedCents: sumInvoiceAmounts(reversed)
    };

}


    // =====================================
    // FUNÇÕES DISPONÍVEIS
    // =====================================

    return {

        VERSION: "12.3.5",

        STORAGE_KEY,
        MAX_INSTALLMENTS,
        MAX_AMOUNT_CENTS,

        BRANDS,
        COLORS,
        CATEGORIES,

        getCards,
        getCard,

        toCents,
        fromCents,
        formatCurrency,
        validateCents,

        validateDay,
        daysInMonth,
        makeDate,
        isValidDate,
        parseDate,
        today,

        monthKey,
        parseMonth,
        addMonths,
        formatMonth,

        getInvoiceDates,
        getFirstInvoice,
        splitInstallments,
        buildInstallments,

        createCard,
        updateCard,
        deleteCard,
        getCardLimits,
        getWalletSummary,

        getPurchases,
        getPurchase,
        previewPurchase,
        createPurchase,
        updatePurchase,
        cancelPurchase,
        canEditPurchase,

        getInstallments,
        getMonthlyInstallments,
        getPurchaseSummary,

        getInvoices,
        getInvoice,
        getInvoiceStatus,
        getInvoiceDetails,
        getMonthlyInvoices,
        getMonthlyInvoiceSummary,
        getFutureInstallments,
        getPaymentHistory,
        PAYMENT_METHODS,
        validateInvoicePayment,
        previewInvoicePayment,
        payInvoice,
        getPayment,
        canReversePayment,
        previewPaymentReversal,
        reversePayment,
        getPaymentSummary

    };

})();

console.log("VELORA - Cards Engine atualizado 12.3.5");
