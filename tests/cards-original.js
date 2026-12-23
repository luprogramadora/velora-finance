// Auditoria recuperada da conversa, versão esperada alterada para 12.3.5. Usa dados fictícios em memória.
(() => {

    const tests = [];

    const original = {
        get: VeloraStorage.get,
        save: VeloraStorage.save,
        add: VeloraStorage.add,
        update: VeloraStorage.update,
        remove: VeloraStorage.remove
    };

    const memory = new Map();

    const clone = value =>
        JSON.parse(JSON.stringify(value));

    function test(name, callback) {

        try {

            tests.push({
                Teste: name,
                Resultado: callback()
                    ? "APROVADO"
                    : "FALHOU"
            });

        } catch (error) {

            tests.push({
                Teste: name,
                Resultado: "ERRO: " + error.message
            });

        }

    }

    function blocked(callback) {

        try {
            callback();
            return false;
        } catch {
            return true;
        }

    }

    try {

        VeloraStorage.get = (key, fallback = []) =>
            memory.has(key)
                ? clone(memory.get(key))
                : clone(fallback);

        VeloraStorage.save = (key, data) => {

            memory.set(key, clone(data));

            return true;

        };

        VeloraStorage.add = (key, data) => {

            const records = VeloraStorage.get(key);

            const item = {
                ...data,
                id: VeloraStorage.generateId(),
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };

            records.push(item);

            VeloraStorage.save(key, records);

            return item;

        };

        VeloraStorage.update = (key, id, changes) => {

            const records = VeloraStorage.get(key);

            const index = records.findIndex(
                item => item.id === id
            );

            if (index === -1) return null;

            records[index] = {
                ...records[index],
                ...changes,
                id
            };

            VeloraStorage.save(key, records);

            return records[index];

        };

        VeloraStorage.remove = (key, id) => {

            const records = VeloraStorage.get(key);

            const filtered = records.filter(
                item => item.id !== id
            );

            if (filtered.length === records.length) {
                return false;
            }

            return VeloraStorage.save(
                key,
                filtered
            );

        };

        test("Versão atualizada", () =>
            VeloraCards.VERSION === "12.3.5"
        );

        const card = VeloraCards.createCard({
            name: "Cartão Teste",
            brand: "Mastercard",
            limitCents: 300000,
            closingDay: 8,
            dueDay: 15
        });

        test("Cartão sem faturas", () =>
            VeloraCards.getInvoices(card.id)
                .length === 0
        );

        const purchase = VeloraCards.createPurchase(
            card.id,
            {
                description: "Notebook",
                amountCents: 120000,
                date: VeloraCards.today(),
                category: "Tecnologia",
                type: "installment",
                installmentCount: 6
            }
        );

        const firstMonth =
            purchase.installments[0].invoiceMonth;

        const reference =
            VeloraCards.parseMonth(firstMonth);

        const invoiceId =
            card.id + ":" + firstMonth;

        test("Geração de seis faturas", () =>
            VeloraCards.getInvoices(card.id)
                .length === 6
        );

        test("Valor individual das faturas", () =>
            VeloraCards.getInvoices(card.id)
                .every(f => f.totalCents === 20000)
        );

        test("Total das seis faturas", () =>
            VeloraCards.getInvoices(card.id)
                .reduce(
                    (sum, f) => sum + f.totalCents,
                    0
                ) === 120000
        );

        test("Identificadores únicos", () => {

            const invoices =
                VeloraCards.getInvoices(card.id);

            return new Set(
                invoices.map(f => f.id)
            ).size === 6;

        });

        test("Consulta por identificador", () =>
            VeloraCards.getInvoice(invoiceId)
                .id === invoiceId
        );

        test("Consulta de fatura inexistente", () =>
            VeloraCards.getInvoice("inexistente")
                === null
        );

        test("Detalhes da fatura", () =>
            VeloraCards.getInvoiceDetails(invoiceId)
                .items[0].description === "Notebook"
        );

        test("Filtro mensal", () =>
            VeloraCards.getMonthlyInvoices(
                reference.month,
                reference.year,
                card.id
            ).length === 1
        );

        test("Valor pendente", () =>
            VeloraCards.getInvoice(invoiceId)
                .pendingCents === 20000
        );

        test("Valor pago inicial", () =>
            VeloraCards.getInvoice(invoiceId)
                .paidCents === 0
        );

        test("Resumo mensal", () => {

            const summary =
                VeloraCards.getMonthlyInvoiceSummary(
                    reference.month,
                    reference.year,
                    card.id
                );

            return summary.totalCents === 20000 &&
                summary.pendingCents === 20000;

        });

        test("Cinco parcelas futuras", () =>
            VeloraCards.getFutureInstallments(
                reference.month,
                reference.year,
                card.id
            ).length === 5
        );

        test("Total das parcelas futuras", () =>
            VeloraCards.getMonthlyInvoiceSummary(
                reference.month,
                reference.year,
                card.id
            ).futureCents === 100000
        );

        const invoice =
            VeloraCards.getInvoice(invoiceId);

        test("Classificação de fatura futura", () =>
            VeloraCards.getInvoiceStatus(
                invoice,
                "2000-01-01"
            ) === "future"
        );

        test("Classificação de fatura aberta", () =>
            VeloraCards.getInvoiceStatus(
                invoice,
                invoice.openingDate
            ) === "open"
        );

        test("Classificação de fatura fechada", () =>
            VeloraCards.getInvoiceStatus(
                invoice,
                invoice.closingDate
            ) === "closed"
        );

        test("No vencimento ainda não está atrasada", () =>
            VeloraCards.getInvoiceStatus(
                invoice,
                invoice.dueDate
            ) === "closed"
        );

        test("Classificação de fatura vencida", () =>
            VeloraCards.getInvoiceStatus(
                invoice,
                "9999-12-31"
            ) === "overdue"
        );

        test("Classificação de fatura paga", () =>
            VeloraCards.getInvoiceStatus({
                ...invoice,
                pendingCents: 0,
                paidCents: invoice.totalCents
            }) === "paid"
        );

        test("Histórico de pagamentos vazio", () =>
            VeloraCards.getPaymentHistory(card.id)
                .length === 0
        );

        const single = VeloraCards.createPurchase(
            card.id,
            {
                description: "Supermercado",
                amountCents: 15000,
                date: VeloraCards.today(),
                category: "Supermercado",
                type: "single"
            }
        );

        test("Agrupamento de duas compras", () =>
            VeloraCards.getInvoice(invoiceId)
                .items.length === 2
        );

        test("Soma das duas compras", () =>
            VeloraCards.getInvoice(invoiceId)
                .totalCents === 35000
        );

        test("Sem duplicidade de faturas", () =>
            VeloraCards.getInvoices(card.id)
                .length === 6
        );

        test("Cancelamento atualiza fatura", () => {

            VeloraCards.cancelPurchase(single.id);

            return VeloraCards.getInvoice(invoiceId)
                .totalCents === 20000;

        });

        test("Histórico cancelado preservado", () =>
            VeloraCards.getPurchase(single.id)
                .status === "cancelled"
        );

        test("Limite permanece correto", () =>
            VeloraCards.getCardLimits(card.id)
                .availableCents === 180000
        );

        test("Proteção do ciclo com histórico", () =>
            blocked(() =>
                VeloraCards.updateCard(card.id, {
                    dueDay: 20
                })
            )
        );

        test("Fevereiro comum: fechamento 30 e vencimento 31", () => {

            const dates = VeloraCards.getInvoiceDates(
                2027, 2, 30, 31
            );

            return dates.closingDate === "2027-02-27" &&
                dates.dueDate === "2027-02-28";

        });

        test("Fevereiro bissexto", () => {

            const dates = VeloraCards.getInvoiceDates(
                2028, 2, 30, 31
            );

            return dates.closingDate === "2028-02-28" &&
                dates.dueDate === "2028-02-29";

        });

        test("Fechamento no mês anterior", () => {

            const dates = VeloraCards.getInvoiceDates(
                2027, 1, 25, 5
            );

            return dates.closingDate === "2026-12-25" &&
                dates.dueDate === "2027-01-05";

        });

        test("Arredondamento preservado", () =>
            JSON.stringify(
                VeloraCards.splitInstallments(10000, 3)
            ) === "[3334,3333,3333]"
        );

        test("Consulta não altera armazenamento", () => {

            const before = JSON.stringify(
                VeloraCards.getCards()
            );

            VeloraCards.getInvoices();
            VeloraCards.getInvoice(invoiceId);

            return before === JSON.stringify(
                VeloraCards.getCards()
            );

        });

    } finally {

        Object.assign(VeloraStorage, original);

        console.table(tests);

        const approved = tests.filter(
            item => item.Resultado === "APROVADO"
        ).length;

        console.log(
            `VELORA: ${approved}/${tests.length} testes aprovados.`
        );

        console.log(
            "Armazenamento original restaurado."
        );

    }

})();