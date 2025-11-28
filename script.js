const API_URL = 'http://localhost:8080';

// Elementos Globais
let myChart = null; // Variável para guardar o gráfico
const transactionForm = document.getElementById('transaction-form-container');

// --- NAVEGAÇÃO ENTRE TELAS ---
function showView(viewName) {
    // Esconde todas as views
    document.querySelectorAll('.view').forEach(el => el.style.display = 'none');
    // Remove classe active do menu
    document.querySelectorAll('.nav-links li').forEach(el => el.classList.remove('active'));

    // Mostra a view selecionada
    document.getElementById(`${viewName}-view`).style.display = 'block';
    
    // Ativa o menu correto (truque simples baseado na ordem)
    const index = viewName === 'dashboard' ? 0 : 1;
    document.querySelectorAll('.nav-links li')[index].classList.add('active');
}

function toggleForm() {
    transactionForm.classList.toggle('hidden');
}

// --- LÓGICA DE DADOS ---

function formatCurrency(value) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

// Carrega tudo ao iniciar
async function init() {
    await loadCategories();
    await loadTransactions();
}

async function loadCategories() {
    const res = await fetch(`${API_URL}/categories`);
    const data = await res.json();
    const categories = Array.isArray(data) ? data : data.content || [];
    
    const select = document.getElementById('category');
    select.innerHTML = '<option value="" disabled selected>Categoria...</option>';
    categories.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat.id;
        opt.innerText = cat.name;
        select.appendChild(opt);
    });
}

async function loadTransactions() {
    const res = await fetch(`${API_URL}/transactions`);
    const data = await res.json();
    const transactions = Array.isArray(data) ? data : data.content || [];

    updateDashboard(transactions);
    renderList(transactions);
    renderChart(transactions);
}

// Atualiza Cards e Lista
function updateDashboard(transactions) {
    const amounts = transactions.map(t => t.type === 'EXPENSE' ? -t.amount : t.amount);
    
    const total = amounts.reduce((acc, item) => (acc += item), 0);
    const income = amounts.filter(item => item > 0).reduce((acc, item) => (acc += item), 0);
    const expense = (amounts.filter(item => item < 0).reduce((acc, item) => (acc += item), 0) * -1);

    document.getElementById('dash-balance').innerText = formatCurrency(total);
    document.getElementById('dash-income').innerText = formatCurrency(income);
    document.getElementById('dash-expense').innerText = formatCurrency(expense);
}

function renderList(transactions) {
    const list = document.getElementById('list');
    list.innerHTML = '';
    
    // Pega as últimas 5 transações para não poluir
    transactions.slice().reverse().forEach(t => {
        const sign = t.type === 'EXPENSE' ? '-' : '+';
        const li = document.createElement('li');
        li.classList.add(t.type);
        li.innerHTML = `
            <div>
                <strong>${t.description}</strong> <br>
                <small style="color: #888">${t.date} | ${t.category ? t.category.name : 'Geral'}</small>
            </div>
            <span>${sign}${formatCurrency(t.amount)}</span>
        `;
        list.appendChild(li);
    });
}

// --- LÓGICA DO GRÁFICO (CHART.JS) ---
function renderChart(transactions) {
    // 1. Filtra apenas despesas
    const expenses = transactions.filter(t => t.type === 'EXPENSE');

    // 2. Agrupa valores por nome da categoria
    const categoryTotals = {};
    expenses.forEach(t => {
        const catName = t.category ? t.category.name : 'Outros';
        if (!categoryTotals[catName]) categoryTotals[catName] = 0;
        categoryTotals[catName] += t.amount;
    });

    // 3. Prepara dados para o Chart.js
    const labels = Object.keys(categoryTotals);
    const values = Object.values(categoryTotals);

    const ctx = document.getElementById('expenseChart').getContext('2d');

    // Se já existe gráfico, destrói para criar novo (evita bugar ao atualizar)
    if (myChart) {
        myChart.destroy();
    }

    myChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#6366F1', '#8B5CF6'],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'right' }
            }
        }
    });
}

// Salvar Transação
document.getElementById('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const transaction = {
        description: document.getElementById('description').value,
        amount: Number(document.getElementById('amount').value),
        date: document.getElementById('date').value,
        type: document.getElementById('type').value,
        category: { id: document.getElementById('category').value }
    };

    const res = await fetch(`${API_URL}/transactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(transaction)
    });

    if (res.ok) {
        alert('Sucesso!');
        document.getElementById('form').reset();
        toggleForm();
        loadTransactions();
    } else {
        alert('Erro ao salvar');
    }
});

// Inicia o app
init();