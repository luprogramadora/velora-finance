"use strict";

// =========================================
// VELORA - DASHBOARD FINANCEIRO
// =========================================

let selectedDate = new Date();
let balanceHidden = false;
let currentBalance = 0;

document.addEventListener("DOMContentLoaded", () => {

    initializeGreeting();
    initializeMonthSelector();
    initializeBalanceVisibility();
    initializeQuickActions();

    renderDashboard();

    document.addEventListener(
        "velora:monthchange",
        renderDashboard
    );

    window.addEventListener("pageshow", renderDashboard);

    window.addEventListener("storage", event => {

        if (
            event.key === "velora_transactions" ||
            event.key === "velora_goals"
        ) {
            renderDashboard();
        }

    });

});

// =========================================
// SAUDAÇÃO AUTOMÁTICA
// =========================================

function initializeGreeting() {

    const greeting = document.getElementById("greeting");

    if (!greeting) return;

    const hour = new Date().getHours();

    let message;

    if (hour < 12) {

        message = "Bom dia, seja bem-vinda!";

    } else if (hour < 18) {

        message = "Boa tarde, seja bem-vinda!";

    } else {

        message = "Boa noite, seja bem-vinda!";

    }

    greeting.textContent = message;

}

// =========================================
// CONTROLE DE MESES E ANOS
// =========================================

function initializeMonthSelector() {

    const previous = document.getElementById("prevMonth");
    const next = document.getElementById("nextMonth");

    if (!previous || !next) return;

    updateMonthDisplay();

    previous.addEventListener("click", () => {
        changeMonth(-1);
    });

    next.addEventListener("click", () => {
        changeMonth(1);
    });

}

function changeMonth(direction) {

    selectedDate = new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth() + direction,
        1
    );

    updateMonthDisplay();

    document.dispatchEvent(
        new CustomEvent("velora:monthchange", {

            detail: {
                month: selectedDate.getMonth() + 1,
                year: selectedDate.getFullYear()
            }

        })
    );

}

function updateMonthDisplay() {

    const currentMonth = document.getElementById("currentMonth");

    if (!currentMonth) return;

    currentMonth.textContent = selectedDate.toLocaleDateString(
        "pt-BR",
        {
            month: "long",
            year: "numeric"
        }
    );

}

// =========================================
// FORMATAÇÃO MONETÁRIA
// =========================================

function formatCurrency(value) {

    return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL"
    }).format(value);

}

// =========================================
// PRIVACIDADE DO SALDO
// =========================================

function initializeBalanceVisibility() {

    const toggle = document.getElementById("toggleBalance");

    if (!toggle) return;

    balanceHidden =
        localStorage.getItem("velora_hide_balance") === "true";

    updateBalanceDisplay();

    toggle.addEventListener("click", () => {

        balanceHidden = !balanceHidden;

        localStorage.setItem(
            "velora_hide_balance",
            String(balanceHidden)
        );

        updateBalanceDisplay();

    });

}

function updateBalanceDisplay() {

    const balance = document.getElementById("totalBalance");
    const toggle = document.getElementById("toggleBalance");

    if (!balance || !toggle) return;

    balance.textContent = balanceHidden
        ? "R$ ••••••"
        : formatCurrency(currentBalance);

    balance.classList.toggle(
        "negative-balance",
        currentBalance < 0 && !balanceHidden
    );

    toggle.innerHTML = balanceHidden
        ? '<i data-lucide="eye-off"></i>'
        : '<i data-lucide="eye"></i>';

    toggle.setAttribute(
        "aria-label",
        balanceHidden ? "Mostrar saldo" : "Ocultar saldo"
    );

    toggle.setAttribute(
        "aria-pressed",
        String(balanceHidden)
    );

    if (typeof lucide !== "undefined") {
        lucide.createIcons();
    }

}

// =========================================
// ATALHOS FINANCEIROS
// =========================================

function initializeQuickActions() {

    const addIncome = document.getElementById("addIncome");
    const addExpense = document.getElementById("addExpense");

    if (addIncome) {

        addIncome.addEventListener("click", () => {

            window.location.href = "pages/receitas.html?new=1";

        });

    }

    if (addExpense) {

        addExpense.addEventListener("click", () => {

            window.location.href = "pages/despesas.html?new=1";

        });

    }

}

// =========================================
// RESUMO FINANCEIRO
// =========================================

function renderDashboard() {

    if (
        typeof VeloraFinance === "undefined" ||
        typeof VeloraStorage === "undefined"
    ) {

        console.error(
            "VELORA: Verifique o carregamento de finance.js e storage.js."
        );

        return;

    }

    const month = selectedDate.getMonth() + 1;
    const year = selectedDate.getFullYear();

    try { VeloraAccounts.syncAccounts(month, year); }
    catch (error) { console.error("Sincronização de contas:", error); document.getElementById("syncWarning").hidden = false; }
    const summary = VeloraFinance.getMonthlySummary(
        month,
        year
    );

    currentBalance = summary.available / 100;

    updateDashboardValue(
        "totalIncome",
        summary.received / 100
    );

    updateDashboardValue(
        "totalExpenses",
        summary.paid / 100
    );

    updateDashboardValue(
        "totalPending",
        summary.pending / 100
    );

    updateDashboardValue(
        "totalSavings",
        VeloraFinance.getTotalSaved() / 100
    );

    updateBalanceDisplay();

    const transactions = VeloraStorage.filterByMonth(

        VeloraStorage.get("transactions"),

        month,

        year

    );

    renderRecentTransactions(transactions);

    renderDashboardGoals();
    renderCharts(month, year);

}

// =========================================
// ATUALIZAR VALORES
// =========================================

function updateDashboardValue(id, value) {

    const element = document.getElementById(id);

    if (element) {

        element.textContent = formatCurrency(value);

    }

}

// =========================================
// PROTEGER TEXTOS DO USUÁRIO
// =========================================

function escapeDashboardHTML(value) {

    const element = document.createElement("div");

    element.textContent = String(value ?? "");

    return element.innerHTML;

}

// =========================================
// MOVIMENTAÇÕES RECENTES
// =========================================

function renderRecentTransactions(transactions) {

    const list = document.getElementById("transactionsList");

    if (!list) return;

    list.replaceChildren();

    const recent = [...transactions]

        .sort((a, b) =>

            b.date.localeCompare(a.date) ||

            String(b.createdAt || "").localeCompare(String(a.createdAt || ""))

        )

        .slice(0, 8);

    if (!recent.length) {

        list.innerHTML = `
            <tr>
                <td colspan="6">
                    Nenhuma movimentação neste mês.
                </td>
            </tr>
        `;

        return;

    }

    recent.forEach(item => {

        const isIncome = item.type === "income";

        const completed = item.status === "completed";

        const status = completed
            ? (isIncome ? "Recebido" : "Pago")
            : "Pendente";

        const date = item.date
            .split("-")
            .reverse()
            .join("/");

        const tr = document.createElement("tr");

        tr.innerHTML = `

            <td>

                <div class="transaction-description">

                    <div class="transaction-icon ${isIncome ? "income" : "expense"}">

                        <i data-lucide="${isIncome ? "arrow-down-left" : "arrow-up-right"}"></i>

                    </div>

                    <strong>
                        ${escapeDashboardHTML(item.description)}
                    </strong>

                </div>

            </td>

            <td>
                ${escapeDashboardHTML(item.category)}
            </td>

            <td>
                ${escapeDashboardHTML(date)}
            </td>

            <td>
                ${isIncome ? "Receita" : "Despesa"}
            </td>

            <td class="${isIncome ? "amount-income" : "amount-expense"}">

                ${isIncome ? "+" : "-"}
                ${formatCurrency(item.amount)}

            </td>

            <td>

                <span class="status-badge ${completed ? "status-completed" : "status-pending"}">

                    ${status}

                </span>

            </td>

        `;

        list.appendChild(tr);

    });

    initializeIcons();

}

// =========================================
// OBJETIVOS NO DASHBOARD
// =========================================

function renderDashboardGoals() {

    const container = document.getElementById("goalsList");

    if (!container) return;

    const goals = VeloraStorage.get("goals");

    const icons = [

        "house",
        "car-front",
        "shield-check",
        "laptop",
        "graduation-cap",
        "plane",
        "heart",
        "shopping-bag",
        "gift",
        "piggy-bank"

    ];

    container.replaceChildren();

    if (!goals.length) {

        container.innerHTML = `

            <div class="goal-empty">

                <i data-lucide="piggy-bank"></i>

                <h3>Comece a construir seus sonhos</h3>

                <p>Crie seu primeiro objetivo financeiro.</p>

                <a href="pages/objetivos.html"
                   class="btn btn-primary">

                    Criar objetivo

                </a>

            </div>

        `;

        initializeIcons();

        return;

    }

    const featured = [...goals]

        .sort((a, b) =>

            Number(a.savedCents >= a.targetCents) -

            Number(b.savedCents >= b.targetCents)

        )

        .slice(0, 4);

    featured.forEach(goal => {

        const percent = goal.targetCents > 0
            ? goal.savedCents / goal.targetCents * 100
            : 0;

        const progress = Math.max(
            0,
            Math.min(100, percent)
        );

        const icon = icons.includes(goal.icon)
            ? goal.icon
            : "piggy-bank";

        const card = document.createElement("article");

        card.className = "dashboard-goal";

        card.innerHTML = `

            <div class="dashboard-goal-header">

                <div class="dashboard-goal-icon">

                    <i data-lucide="${icon}"></i>

                </div>

                <div class="dashboard-goal-title">

                    <h4>${escapeDashboardHTML(goal.name)}</h4>

                    <p>

                        Meta:
                        ${formatCurrency(goal.targetCents / 100)}

                    </p>

                </div>

                <span class="dashboard-goal-percent">

                    ${percent.toFixed(1).replace(".", ",")}%

                </span>

            </div>

            <div class="dashboard-goal-value">

                ${formatCurrency(goal.savedCents / 100)}

            </div>

            <div class="savings-progress"
                 role="progressbar"
                 aria-label="Progresso do objetivo"
                 aria-valuemin="0"
                 aria-valuemax="100"
                 aria-valuenow="${progress}">

                <div class="savings-progress-fill"
                     style="width:${progress}%">

                </div>

            </div>

            <a href="pages/objetivos.html"
               class="dashboard-goal-link">

                Gerenciar cofrinho

                <i data-lucide="arrow-right"></i>

            </a>

        `;

        container.appendChild(card);

    });

    initializeIcons();

}

