"use strict";

// =========================================
// VELORA - RECEITAS E DESPESAS
// VERSÃO 11.7.3 - SINCRONIZAÇÃO DE CONTAS
// =========================================

console.log("VELORA - Transactions atualizado 11.7.3");

document.addEventListener("DOMContentLoaded", () => {

    const type = document.body.dataset.type;

    if (!["income", "expense"].includes(type)) return;

    const isIncome = type === "income";

    const name = isIncome ? "receita" : "despesa";

    // =====================================
    // CATEGORIAS
    // =====================================

    const categories = isIncome
        ? [
            "Salário",
            "Renda extra",
            "Freelance",
            "Vendas",
            "Comissões",
            "Benefícios",
            "Investimentos",
            "Presentes",
            "Outros"
        ]
        : [
            "Moradia",
            "Alimentação",
            "Supermercado",
            "Água",
            "Energia",
            "Internet",
            "Telefone",
            "Assinaturas",
            "Seguros",
            "Transporte",
            "Saúde",
            "Educação",
            "Crianças",
            "Lazer",
            "Compras",
            "Dívidas",
            "Outros"
        ];

    const $ = id => document.getElementById(id);

    const modal = $("transactionModal");

    const form = $("transactionForm");

    const rows = $("transactionRows");

    // =====================================
    // FUNÇÕES AUXILIARES
    // =====================================

    const currency = value =>
        new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL"
        }).format(value);

    function today() {

        const now = new Date();

        return [

            now.getFullYear(),

            String(now.getMonth() + 1)
                .padStart(2, "0"),

            String(now.getDate())
                .padStart(2, "0")

        ].join("-");

    }

    function escapeHTML(value) {

        const element = document.createElement("div");

        element.textContent = String(value ?? "");

        return element.innerHTML;

    }

    function formatDate(date) {

        return date
            ? date.split("-").reverse().join("/")
            : "—";

    }

    function refreshIcons() {

        if (typeof lucide !== "undefined") {

            lucide.createIcons();

        }

    }

    // =====================================
    // CARREGAR CATEGORIAS
    // =====================================

    categories.forEach(category => {

        $("category").add(
            new Option(category, category)
        );

        $("filterCategory").add(
            new Option(category, category)
        );

    });

    $("filterMonth").value = today().slice(0, 7);

    // =====================================
    // MENSAGENS
    // =====================================

    function showToast(message, error = false) {

        const toast = document.createElement("div");

        toast.className = error
            ? "toast error"
            : "toast";

        toast.innerHTML = `

            <i data-lucide="${error
                ? "alert-circle"
                : "circle-check"}"></i>

            <span>${escapeHTML(message)}</span>

        `;

        $("toastContainer").appendChild(toast);

        refreshIcons();

        setTimeout(

            () => toast.remove(),

            error ? 7000 : 3500

        );

    }

    // =====================================
    // PROTEÇÃO FINANCEIRA
    // =====================================

    function financeAvailable() {

        return typeof VeloraFinance !== "undefined" &&

            typeof VeloraFinance
                .validateTransactionChange === "function" &&

            typeof VeloraFinance
                .validateTransactionRemoval === "function";

    }

    function isLinkedAccount(item) {

        return Boolean(

            item && (

                item.source === "account" ||

                item.accountId

            )

        );

    }

    function showProtection(message) {

        alert(

            "VELORA - PROTEÇÃO FINANCEIRA\n\n" +

            message

        );

    }

    function checkManualTransaction(id) {

        const current = VeloraStorage.findById(

            "transactions",

            id

        );

        if (!current || current.type !== type) {

            showToast(
                "Movimentação não encontrada.",
                true
            );

            return false;

        }

        if (isLinkedAccount(current)) {

            showToast(

                "Gerencie este registro na página Minhas contas.",

                true

            );

            return false;

        }

        return true;

    }

    // =====================================
    // ABRIR FORMULÁRIO
    // =====================================

    function openForm(item = null) {

        if (isLinkedAccount(item)) {

            showToast(

                "Gerencie este registro na página Minhas contas.",

                true

            );

            return;

        }

        form.reset();

        $("transactionId").value = item?.id || "";

        $("modalTitle").textContent = item

            ? `Editar ${name}`

            : `Nova ${name}`;

        $("description").value =
            item?.description || "";

        $("amount").value =
            item?.amount || "";

        $("date").value =
            item?.date || today();

        $("category").value =
            item?.category || "";

        $("status").value =
            item?.status || "completed";

        $("notes").value =
            item?.notes || "";

        modal.showModal();

        $("description").focus();

    }

    $("newTransaction").addEventListener(

        "click",

        () => openForm()

    );

    $("closeModal").addEventListener(

        "click",

        () => modal.close()

    );

    $("cancelTransaction").addEventListener(

        "click",

        () => modal.close()

    );

    // =====================================
    // SALVAR REGISTRO COM PROTEÇÃO
    // =====================================

    form.addEventListener("submit", event => {

        event.preventDefault();

        const id = $("transactionId").value;

        const amount = Number($("amount").value);

        const description =
            $("description").value.trim();

        const category = $("category").value;

        const date = $("date").value;

        const status = $("status").value;

        // VALIDAR DADOS

        if (

            !description ||

            !Number.isFinite(amount) ||

            amount <= 0 ||

            amount > 999999999 ||

            !categories.includes(category) ||

            !date ||

            !["completed", "pending"].includes(status)

        ) {

            showToast(

                "Confira os dados informados.",

                true

            );

            return;

        }

        // IMPEDIR EDIÇÃO DE CONTAS VINCULADAS

        if (id && !checkManualTransaction(id)) {

            return;

        }

        const item = {

            type,

            description,

            amount: Math.round(amount * 100) / 100,

            category,

            date,

            status,

            notes: $("notes").value.trim()

        };

        // VERIFICAR CENTRAL FINANCEIRA

        if (!financeAvailable()) {

            showProtection(

                "A central financeira não foi carregada. " +

                "Nenhuma alteração foi salva."

            );

            return;

        }

        try {

            // SIMULAR ALTERAÇÃO ANTES DE SALVAR

            const validation =

                VeloraFinance.validateTransactionChange(

                    id || null,

                    item

                );

            if (!validation.valid) {

                showProtection(validation.message);

                return;

            }

            // SALVAR SOMENTE APÓS VALIDAÇÃO

            const result = id

                ? VeloraStorage.update(

                    "transactions",

                    id,

                    item

                )

                : VeloraStorage.add(

                    "transactions",

                    item

                );

            if (!result) {

                showToast(

                    "Não foi possível salvar.",

                    true

                );

                return;

            }

            $("filterMonth").value =
                item.date.slice(0, 7);

            $("searchTransaction").value = "";

            $("filterCategory").value = "";

            $("filterStatus").value = "";

            modal.close();

            renderTransactions();

            showToast(

                id

                    ? "Registro atualizado com sucesso!"

                    : "Registro cadastrado com sucesso!"

            );

        } catch (error) {

            console.error(error);

            showToast(

                "Erro ao salvar: " + error.message,

                true

            );

        }

    });

    // =====================================
    // EXCLUIR REGISTRO COM PROTEÇÃO
    // =====================================

    function deleteTransaction(item) {

        if (!checkManualTransaction(item.id)) {

            return;

        }

        const confirmed = confirm(

            `Deseja excluir esta ${name}?`

        );

        if (!confirmed) return;

        if (!financeAvailable()) {

            showProtection(

                "A central financeira não foi carregada. " +

                "Nenhum registro foi excluído."

            );

            return;

        }

        try {

            // SIMULAR EXCLUSÃO

            const validation =

                VeloraFinance.validateTransactionRemoval(

                    item.id

                );

            if (!validation.valid) {

                showProtection(validation.message);

                return;

            }

            // EXCLUIR SOMENTE APÓS VALIDAÇÃO

            const removed = VeloraStorage.remove(

                "transactions",

                item.id

            );

            if (!removed) {

                showToast(

                    "Erro ao excluir registro.",

                    true

                );

                return;

            }

            renderTransactions();

            showToast(

                "Registro excluído com sucesso!"

            );

        } catch (error) {

            console.error(error);

            showToast(

                "Erro ao excluir: " + error.message,

                true

            );

        }

    }

    // =====================================
    // ATUALIZAR TELA
    // =====================================

    function synchronizeExpenseAccounts(month) {
        if (isIncome) return;

        let notice = $("expenseSyncError");
        try {
            if (typeof VeloraAccounts === "undefined" ||
                typeof VeloraAccounts.syncAccounts !== "function") {
                throw new Error("Motor de contas indisponível.");
            }
            if (month) {
                const [year, selectedMonth] = month.split("-").map(Number);
                VeloraAccounts.syncAccounts(selectedMonth, year);
            } else {
                VeloraAccounts.syncAccounts();
            }
            if (notice) notice.remove();
        } catch (error) {
            console.error("VELORA: Erro ao sincronizar despesas.", error);
            if (!notice) {
                notice = document.createElement("div");
                notice.id = "expenseSyncError";
                notice.setAttribute("role", "alert");
                notice.style.cssText = "padding:14px;margin-bottom:16px;border-radius:12px;background:var(--danger-light,#F7E8E5);color:var(--danger,#B66C65);";
                document.querySelector(".finance-page").prepend(notice);
            }
            notice.textContent = "Não foi possível sincronizar as contas. Os valores exibidos podem estar desatualizados.";
        }
    }

    function renderTransactions() {

        const month = $("filterMonth").value;

        synchronizeExpenseAccounts(month);

        const search = $("searchTransaction")

            .value.trim().toLowerCase();

        const category = $("filterCategory").value;

        const status = $("filterStatus").value;

        const all = VeloraStorage

            .get("transactions")

            .filter(item => item.type === type);

        const monthly = all.filter(item =>

            !month ||

            item.date.startsWith(month + "-")

        );

        // =================================
        // CÁLCULOS EM CENTAVOS
        // =================================

        const sum = items =>

            items.reduce(

                (total, item) =>

                    total +

                    Math.round(Number(item.amount) * 100),

                0

            ) / 100;

        const total = sum(monthly);

        const completed = sum(

            monthly.filter(

                item => item.status === "completed"

            )

        );

        const pending = sum(

            monthly.filter(

                item => item.status === "pending"

            )

        );

        $("transactionTotal").textContent =

            currency(total);

        $("transactionCompleted").textContent =

            currency(completed);

        $("transactionPending").textContent =

            currency(pending);

        // =================================
        // FILTROS
        // =================================

        const filtered = monthly.filter(item => {

            const matchesSearch =

                item.description.toLowerCase()
                    .includes(search) ||

                item.category.toLowerCase()
                    .includes(search);

            return matchesSearch &&

                (!category ||

                    item.category === category) &&

                (!status ||

                    item.status === status);

        }).sort((a, b) =>

            b.date.localeCompare(a.date) ||

            String(b.createdAt || "").localeCompare(

                String(a.createdAt || "")

            )

        );

        rows.replaceChildren();

        $("transactionCount").textContent =

            `${filtered.length} registro(s)`;

        if (!filtered.length) {

            rows.innerHTML = `

                <tr>

                    <td colspan="6">

                        Nenhuma movimentação encontrada.

                    </td>

                </tr>

            `;

            return;

        }

        // =================================
        // CRIAR LINHAS DA TABELA
        // =================================

        filtered.forEach(item => {

            const tr = document.createElement("tr");

            const completed =
                item.status === "completed";

            const statusText = completed

                ? (isIncome ? "Recebido" : "Pago")

                : "Pendente";

            tr.innerHTML = `

                <td>

                    <strong>

                        ${escapeHTML(item.description)}

                    </strong>

                </td>

                <td>

                    ${escapeHTML(item.category)}

                </td>

                <td>

                    ${escapeHTML(formatDate(item.date))}

                </td>

                <td class="${isIncome

                    ? "amount-income"

                    : "amount-expense"}">

                    ${currency(item.amount)}

                </td>

                <td>

                    <span class="status-badge ${completed

                    ? "status-completed"

                    : "status-pending"}">

                        ${statusText}

                    </span>

                </td>

                <td>

                    <div class="row-actions"></div>

                </td>

            `;

            const actions = tr.querySelector(".row-actions");

            // =============================
            // CONTAS VINCULADAS
            // =============================

            if (isLinkedAccount(item)) {

                const link = document.createElement("a");

                link.href = "contas.html";

                link.className = "linked-account-button";

                link.title = "Gerenciar conta vinculada";

                link.innerHTML = `

                    <i data-lucide="link"></i>

                    Gerenciar conta

                `;

                actions.appendChild(link);

            } else {

                // =========================
                // BOTÃO EDITAR
                // =========================

                const editButton =
                    document.createElement("button");

                editButton.type = "button";

                editButton.className =
                    "action-button edit";

                editButton.title = "Editar";

                editButton.setAttribute(

                    "aria-label",

                    "Editar registro"

                );

                editButton.innerHTML =

                    '<i data-lucide="pencil"></i>';

                editButton.addEventListener(

                    "click",

                    () => openForm(item)

                );

                actions.appendChild(editButton);

                // =========================
                // BOTÃO EXCLUIR
                // =========================

                const deleteButton =
                    document.createElement("button");

                deleteButton.type = "button";

                deleteButton.className =
                    "action-button delete";

                deleteButton.title = "Excluir";

                deleteButton.setAttribute(

                    "aria-label",

                    "Excluir registro"

                );

                deleteButton.innerHTML =

                    '<i data-lucide="trash-2"></i>';

                deleteButton.addEventListener(

                    "click",

                    () => deleteTransaction(item)

                );

                actions.appendChild(deleteButton);

            }

            rows.appendChild(tr);

        });

        refreshIcons();

    }

    // =====================================
    // EVENTOS DOS FILTROS
    // =====================================

    $("searchTransaction").addEventListener(

        "input",

        renderTransactions

    );

    [

        "filterMonth",

        "filterCategory",

        "filterStatus"

    ].forEach(id => {

        $(id).addEventListener(

            "change",

            renderTransactions

        );

    });

    // =====================================
    // SINCRONIZAÇÃO LOCAL
    // =====================================

    window.addEventListener("storage", event => {

        if (

            event.key === "velora_transactions" ||

            event.key === "velora_goals" ||

            event.key === "velora_accounts" ||

            event.key === null

        ) {

            renderTransactions();

        }

    });

    window.addEventListener(

        "pageshow",

        renderTransactions

    );

    // =====================================
    // INICIALIZAÇÃO
    // =====================================

    if (!financeAvailable()) {

        console.error(

            "VELORA: finance.js não foi carregado corretamente."

        );

        showToast(

            "Central financeira indisponível. Alterações bloqueadas.",

            true

        );

    }

    renderTransactions();

});

