/**
 * PRECISION SYSTEM - GESTÃO DE OFICINAS V4
 * JAVASCRIPT REVISADO, SINCRONIZADO E COMPLETO
 */

// ==========================================
// ESTADO GLOBAL E PERSISTÊNCIA
// ==========================================
const SENHA_ADMIN = '123';
let estoque = JSON.parse(localStorage.getItem('estoque')) || [];
let clientes = JSON.parse(localStorage.getItem('clientes')) || [];
let ordensServico = JSON.parse(localStorage.getItem('ordens')) || [];
let ordensFinalizadas = JSON.parse(localStorage.getItem('finalizadas')) || [];
let contadorOS = parseInt(localStorage.getItem('contadorOS')) || 1001;

let pecasTemp = []; 
let acaoAposSenha = null;

// ==========================================
// CONTROLE DE ACESSO (LOGIN)
// ==========================================
function verificarLogin() {
    const logado = sessionStorage.getItem('logado') === 'true';
    const loginCont = document.getElementById('login-container');
    const mainApp = document.getElementById('main-app');

    if (logado) {
        loginCont.style.display = 'none';
        mainApp.style.display = 'block';
        renderizarTudo();
    } else {
        loginCont.style.display = 'flex';
        mainApp.style.display = 'none';
    }
}

document.getElementById('loginForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const user = document.getElementById('username').value;
    const pass = document.getElementById('password').value;

    if (user === 'admin' && pass === SENHA_ADMIN) {
        sessionStorage.setItem('logado', 'true');
        verificarLogin();
    } else {
        alert("Usuário ou senha inválidos.");
    }
});

function logout() {
    sessionStorage.removeItem('logado');
    location.reload();
}

// ==========================================
// SISTEMA DE SEGURANÇA (MODAL DE SENHA)
// ==========================================
function solicitarSenhaAdmin(callback) {
    acaoAposSenha = callback;
    const modal = document.getElementById('passwordModal');
    const input = document.getElementById('adminPasswordInput');
    input.value = '';
    modal.style.display = 'flex';
    input.focus();

    input.onkeydown = (e) => {
        if (e.key === 'Enter') confirmarValidacaoSenha();
    };
}

function confirmarValidacaoSenha() {
    const input = document.getElementById('adminPasswordInput');
    if (input.value === SENHA_ADMIN) {
        document.getElementById('passwordModal').style.display = 'none';
        if (acaoAposSenha) acaoAposSenha();
        acaoAposSenha = null;
    } else {
        alert("Senha incorreta!");
        input.value = '';
    }
}

function cancelarValidacaoSenha() {
    document.getElementById('passwordModal').style.display = 'none';
    acaoAposSenha = null;
}

// ==========================================
// GESTÃO DE ESTOQUE & BUSCA
// ==========================================
document.getElementById('estoqueForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const codigo = document.getElementById('estCodigo').value.toUpperCase();
    const nome = document.getElementById('estNome').value.toUpperCase();
    const preco = parseFloat(document.getElementById('estPreco').value) || 0;
    const novaQtd = parseInt(document.getElementById('estQtd').value) || 0;

    const indice = estoque.findIndex(p => p.codigo === codigo);

    const salvarPeca = () => {
        const peca = { 
            id: indice >= 0 ? estoque[indice].id : Date.now(), 
            codigo, nome, preco, qtd: novaQtd 
        };
        if (indice >= 0) estoque[indice] = peca;
        else estoque.push(peca);
        salvarSincronizar();
        e.target.reset();
    };

    if (indice >= 0) solicitarSenhaAdmin(salvarPeca);
    else salvarPeca();
});

function renderizarEstoque() {
    const busca = document.getElementById('buscaPeca').value.toUpperCase();
    const corpo = document.getElementById('corpoEstoque');
    const selectOS = document.getElementById('selectPecaEstoque');

    const estoqueFiltrado = estoque.filter(p => 
        p.nome.includes(busca) || p.codigo.includes(busca)
    );

    corpo.innerHTML = estoqueFiltrado.map(p => `
        <tr>
            <td>${p.codigo}</td>
            <td>${p.nome}</td>
            <td>R$ ${p.preco.toFixed(2)}</td>
            <td><strong style="color: ${p.qtd <= 2 ? 'var(--danger)' : 'inherit'}">${p.qtd}</strong></td>
            <td style="text-align: right;" class="no-print">
                <button onclick="prepararEdicaoEstoque(${p.id})" class="btn-secondary">Editar</button>
            </td>
        </tr>
    `).join('');

    selectOS.innerHTML = '<option value="">Selecione uma peça...</option>' + 
        estoque.filter(p => p.qtd > 0).map(p => 
            `<option value="${p.id}">${p.nome} (Estoque: ${p.qtd})</option>`
        ).join('');
}

// ==========================================
// GERENCIAMENTO DIÁRIO (DASHBOARD)
// ==========================================
function renderizarDashboard() {
    const hoje = new Date().toLocaleDateString('pt-BR');
    const finalizadasHoje = ordensFinalizadas.filter(o => o.dataFinalizacao === hoje);

    let pecasValor = 0;
    let servicoValor = 0;

    finalizadasHoje.forEach(os => {
        os.pecas.forEach(p => {
            if (p.codigo === 'SERV') servicoValor += (p.qtd * p.preco);
            else pecasValor += (p.qtd * p.preco);
        });
    });

    document.getElementById('faturamentoPecas').innerText = `R$ ${pecasValor.toFixed(2)}`;
    document.getElementById('faturamentoServico').innerText = `R$ ${servicoValor.toFixed(2)}`;
    document.getElementById('faturamentoTotal').innerText = `R$ ${(pecasValor + servicoValor).toFixed(2)}`;
    document.getElementById('qtdFinalizadasDia').innerText = finalizadasHoje.length;

    document.getElementById('corpoDiario').innerHTML = finalizadasHoje.map(o => `
        <tr>
            <td>#${o.numero}</td>
            <td>${o.cliente.nome} | <strong>${o.placa}</strong></td>
            <td>R$ ${o.totalFinal.toFixed(2)}</td>
            <td><span class="badge" style="background:var(--success); color:white;">Pago</span></td>
        </tr>
    `).join('');
}

// ==========================================
// LÓGICA DE O.S. (PÁTIO)
// ==========================================
document.getElementById('addPeca')?.addEventListener('click', () => {
    const id = document.getElementById('selectPecaEstoque').value;
    const qtd = parseInt(document.getElementById('qtdPeca').value);
    const itemEst = estoque.find(e => e.id == id);

    if (itemEst && qtd > 0 && qtd <= itemEst.qtd) {
        itemEst.qtd -= qtd;
        pecasTemp.push({ codigo: itemEst.codigo, nome: itemEst.nome, preco: itemEst.preco, qtd: qtd });
        renderizarPecasTemp();
        renderizarEstoque();
        document.getElementById('qtdPeca').value = '';
    } else {
        alert("Quantidade inválida ou estoque insuficiente.");
    }
});

function renderizarPecasTemp() {
    document.getElementById('listaPecasTemp').innerHTML = pecasTemp.map((p, i) => `
        <li>${p.qtd}x ${p.nome} - R$ ${(p.qtd * p.preco).toFixed(2)} 
            <button type="button" onclick="estornarPecaTemp(${i})">✕</button>
        </li>
    `).join('');
}

function estornarPecaTemp(index) {
    const p = pecasTemp[index];
    const itemEst = estoque.find(e => e.codigo === p.codigo);
    if (itemEst) itemEst.qtd += p.qtd;
    pecasTemp.splice(index, 1);
    renderizarPecasTemp();
    renderizarEstoque();
}

document.getElementById('osForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const idCliente = document.getElementById('selectClienteOS').value;
    const cliente = clientes.find(c => c.id == idCliente);

    if (!cliente) return alert("Selecione um cliente.");

    const novaOS = {
        numero: contadorOS++,
        cliente: cliente,
        placa: cliente.placa,
        data: document.getElementById('osData').value,
        pecas: [{ codigo: 'SERV', nome: 'MÃO DE OBRA', qtd: 1, preco: 0 }, ...pecasTemp]
    };

    ordensServico.push(novaOS);
    pecasTemp = [];
    salvarSincronizar();
    e.target.reset();
    document.getElementById('listaPecasTemp').innerHTML = '';
});

// ==========================================
// CLIENTES & MÁSCARA DE TELEFONE
// ==========================================
function formatarTelefone(input) {
    let v = input.value.replace(/\D/g, "");
    if (v.length > 11) v = v.slice(0, 11);
    if (v.length > 10) {
        input.value = "(" + v.slice(0, 2) + ") " + v.slice(2, 7) + "-" + v.slice(7);
    } else if (v.length > 6) {
        input.value = "(" + v.slice(0, 2) + ") " + v.slice(2, 6) + "-" + v.slice(6);
    } else if (v.length > 2) {
        input.value = "(" + v.slice(0, 2) + ") " + v.slice(2);
    } else if (v.length > 0) {
        input.value = "(" + v;
    }
}

document.getElementById('clienteForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const novo = {
        id: Date.now(),
        nome: document.getElementById('cliNome').value.toUpperCase(),
        telefone: document.getElementById('cliTelefone').value,
        placa: document.getElementById('cliPlaca').value.toUpperCase(),
        marca: document.getElementById('cliMarca').value.toUpperCase(),
        modelo: document.getElementById('cliModelo').value.toUpperCase(),
        ano: document.getElementById('cliAno').value,
        obs: document.getElementById('cliObs').value
    };
    clientes.push(novo);
    salvarSincronizar();
    e.target.reset();
});

// ==========================================
// FUNÇÕES DE APOIO E RENDERIZAÇÃO
// ==========================================
function salvarSincronizar() {
    localStorage.setItem('estoque', JSON.stringify(estoque));
    localStorage.setItem('clientes', JSON.stringify(clientes));
    localStorage.setItem('ordens', JSON.stringify(ordensServico));
    localStorage.setItem('finalizadas', JSON.stringify(ordensFinalizadas));
    localStorage.setItem('contadorOS', contadorOS);
    renderizarTudo();
}

function renderizarTudo() {
    renderizarClientes();
    renderizarEstoque();
    renderizarPatio();
    renderizarHistorico();
    renderizarDashboard();
}

function renderizarClientes() {
    const corpo = document.getElementById('corpoClientes');
    const select = document.getElementById('selectClienteOS');
    
    corpo.innerHTML = clientes.map(c => `
        <tr>
            <td>${c.nome}</td>
            <td><strong>${c.placa}</strong></td>
            <td>${c.marca} ${c.modelo}</td>
            <td>${c.telefone}</td>
            <td style="text-align: right;">
                <button onclick="solicitarSenhaAdmin(() => { clientes = clientes.filter(cli => cli.id !== ${c.id}); salvarSincronizar(); })" style="color:var(--danger); border:none; background:none; cursor:pointer;">✕</button>
            </td>
        </tr>
    `).join('');

    select.innerHTML = '<option value="">Selecione um cliente...</option>' + 
        clientes.map(c => `<option value="${c.id}">${c.nome} | ${c.placa}</option>`).join('');
}

function renderizarPatio() {
    const busca = document.getElementById('buscaPlaca').value.toUpperCase();
    document.getElementById('gridOrdens').innerHTML = ordensServico
        .filter(o => o.placa.includes(busca))
        .map(o => `
            <div class="os-card" onclick="abrirModal('${o.placa}')">
                <small>O.S. #${o.numero}</small>
                <h4>${o.placa}</h4>
                <p><strong>${o.cliente.nome}</strong></p>
                <p>${o.cliente.marca} ${o.cliente.modelo}</p>
            </div>
        `).join('');
}

function renderizarHistorico() {
    document.getElementById('corpoHistorico').innerHTML = ordensFinalizadas.map(o => `
        <tr>
            <td>${o.placa}</td>
            <td>${o.cliente.nome}</td>
            <td>${o.dataFinalizacao}</td>
            <td>R$ ${o.totalFinal.toFixed(2)}</td>
            <td style="text-align: right;"><button onclick="abrirModal('${o.placa}', true)" class="btn-outline">Ver</button></td>
        </tr>
    `).reverse().join('');
}

// ==========================================
// MODAIS E NAVEGAÇÃO
// ==========================================
function switchTab(tab) {
    document.querySelectorAll('.tab-pane').forEach(p => p.style.display = 'none');
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    document.getElementById(`tab-${tab}`).style.display = 'block';
    document.getElementById(`btn-tab-${tab}`).classList.add('active');
    if(tab === 'dashboard') renderizarDashboard();
}

function abrirModal(placa, historico = false) {
    const os = historico ? ordensFinalizadas.find(o => o.placa === placa) : ordensServico.find(o => o.placa === placa);
    if (!os) return;

    document.getElementById('modalTitle').innerText = `O.S. #${os.numero}`;
    document.getElementById('modalPlacaBadge').innerText = os.placa;
    document.getElementById('modalClienteInfo').innerHTML = `
        <p><strong>Proprietário:</strong> ${os.cliente.nome} | <strong>Veículo:</strong> ${os.cliente.marca} ${os.cliente.modelo}</p>
    `;

    let total = 0;
    document.getElementById('modalListaItens').innerHTML = os.pecas.map((p, i) => {
        const sub = p.qtd * p.preco;
        total += sub;
        return `<tr>
            <td>${p.nome}</td>
            <td>${p.qtd}</td>
            <td>${p.codigo === 'SERV' && !historico ? `<input type="number" step="0.01" value="${p.preco}" onchange="atualizarPrecoServico(${os.numero}, this.value)">` : `R$ ${p.preco.toFixed(2)}`}</td>
            <td>R$ ${sub.toFixed(2)}</td>
            <td class="no-print">${!historico && p.codigo !== 'SERV' ? `<button onclick="removerItemOS(${os.numero}, ${i})">✕</button>` : '-'}</td>
        </tr>`;
    }).join('');

    document.getElementById('modalTotal').innerText = `R$ ${total.toFixed(2)}`;
    document.getElementById('btn-excluir-os').style.display = historico ? 'none' : 'block';
    document.getElementById('btn-finalizar-modal').style.display = historico ? 'none' : 'block';

    document.getElementById('btn-excluir-os').onclick = () => solicitarSenhaAdmin(() => {
        const idx = ordensServico.findIndex(o => o.numero === os.numero);
        ordensServico[idx].pecas.forEach(p => {
            if (p.codigo !== 'SERV') {
                const item = estoque.find(e => e.codigo === p.codigo);
                if (item) item.qtd += p.qtd;
            }
        });
        ordensServico.splice(idx, 1);
        salvarSincronizar();
        fecharModal();
    });

    document.getElementById('btn-finalizar-modal').onclick = () => {
        const idx = ordensServico.findIndex(o => o.numero === os.numero);
        const final = ordensServico.splice(idx, 1)[0];
        final.dataFinalizacao = new Date().toLocaleDateString('pt-BR');
        final.totalFinal = total;
        ordensFinalizadas.push(final);
        salvarSincronizar();
        fecharModal();
    };

    document.getElementById('osModal').style.display = 'flex';
}

function atualizarPrecoServico(num, valor) {
    const os = ordensServico.find(o => o.numero === num);
    if (os) {
        os.pecas[0].preco = parseFloat(valor) || 0;
        abrirModal(os.placa);
    }
}

function removerItemOS(numOS, indexPeca) {
    const os = ordensServico.find(o => o.numero === numOS);
    if (os) {
        const p = os.pecas[indexPeca];
        const itemEst = estoque.find(e => e.codigo === p.codigo);
        if (itemEst) itemEst.qtd += p.qtd;
        os.pecas.splice(indexPeca, 1);
        salvarSincronizar();
        abrirModal(os.placa);
    }
}

function fecharModal() { document.getElementById('osModal').style.display = 'none'; }

function vincularPlacaAutomatica() {
    const id = document.getElementById('selectClienteOS').value;
    const cli = clientes.find(c => c.id == id);
    document.getElementById('osPlacaExibicao').value = cli ? cli.placa : '';
}

function prepararEdicaoEstoque(id) {
    const p = estoque.find(e => e.id === id);
    if (p) {
        document.getElementById('estCodigo').value = p.codigo;
        document.getElementById('estNome').value = p.nome;
        document.getElementById('estPreco').value = p.preco;
        document.getElementById('estQtd').value = p.qtd;
        window.scrollTo(0,0);
    }
}

// Inicialização
verificarLogin();