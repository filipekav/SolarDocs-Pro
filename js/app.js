/**
 * Controlador Principal da Aplicação SolarDocs Pro
 * Gerencia Dashboard de Projetos, Editor de Documentos, Navegação e Auto-Save
 */

document.addEventListener('DOMContentLoaded', () => {
    // Inicialização de Estado
    let currentView = 'dashboard'; // 'dashboard' | 'editor'
    let activeProjectId = ProjectStorage.getActiveId();
    let activeDocType = 'diagrama'; // 'diagrama' | 'memorial' | 'formulario' | 'planta'
    let selectedPrancha = 'all'; // 'all', '1', '2', '3', '4', '5', '6'
    let selectedMemorialModel = 'simplificado'; // 'simplificado' | 'completo'
    let selectedSup10Model = 'rev05'; // 'rev05' | 'rev17'
    let searchQuery = '';
    let autoSaveTimeout = null;
    let projectToDeleteId = null;
    let modalMode = 'create'; // 'create' | 'rename'

    // Elementos do DOM - Vistas
    const viewDashboard = document.getElementById('viewDashboard');
    const viewEditor = document.getElementById('viewEditor');

    // Elementos do DOM - Dashboard
    const projectsGrid = document.getElementById('projectsGrid');
    const emptyProjectsState = document.getElementById('emptyProjectsState');
    const searchProjectsInput = document.getElementById('searchProjectsInput');
    const metricTotalProjects = document.getElementById('metricTotalProjects');
    const metricTotalPower = document.getElementById('metricTotalPower');
    const metricTotalAReceber = document.getElementById('metricTotalAReceber');
    const metricTotalRecebido = document.getElementById('metricTotalRecebido');
    const projectCountBadge = document.getElementById('projectCountBadge');
    const btnNewProject = document.getElementById('btnNewProject');
    const btnEmptyNewProject = document.getElementById('btnEmptyNewProject');
    const btnImportJson = document.getElementById('btnImportJson');
    const importFileInput = document.getElementById('importFileInput');
    const btnExportAll = document.getElementById('btnExportAll');

    // Elementos do DOM - Editor
    const btnBackToDashboard = document.getElementById('btnBackToDashboard');
    const activeProjectTitle = document.getElementById('activeProjectTitle');
    const btnRenameProject = document.getElementById('btnRenameProject');
    const activeProjectPowerBadge = document.getElementById('activeProjectPowerBadge');
    const activeProjectUcBadge = document.getElementById('activeProjectUcBadge');
    const activeProjectStatusBadge = document.getElementById('activeProjectStatusBadge');
    const activeProjectPaymentBadge = document.getElementById('activeProjectPaymentBadge');
    const statusFiltersBar = document.getElementById('statusFiltersBar');
    const paymentFiltersBar = document.getElementById('paymentFiltersBar');
    const companyFiltersBar = document.getElementById('companyFiltersBar');
    const companySummaryContainer = document.getElementById('companySummaryContainer');
    const selectEmpresaProjeto = document.getElementById('selectEmpresaProjeto');
    const newProjectCompanyGroup = document.getElementById('newProjectCompanyGroup');
    const newProjectCompanySelect = document.getElementById('newProjectCompanySelect');
    const btnTestSolicitacaoLink = document.getElementById('btnTestSolicitacaoLink');
    let selectedStatusFilter = 'all';
    let selectedPayFilter = 'all';
    let selectedCompanyFilter = 'all';

    const autoSaveIndicator = document.getElementById('autoSaveIndicator');
    const btnDiagrama = document.getElementById('btnDiagrama');
    const btnMemorial = document.getElementById('btnMemorial');
    const btnFormulario = document.getElementById('btnFormulario');
    const btnPlanta = document.getElementById('btnPlanta');
    const plantaControlsBar = document.getElementById('plantaControlsBar');
    const selectPlantaLote = document.getElementById('selectPlantaLote');
    const wrapPlantaRuaLateral = document.getElementById('wrapPlantaRuaLateral');
    const inputPlantaRuaLateral = document.getElementById('inputPlantaRuaLateral');
    const inputPlantaLargura = document.getElementById('inputPlantaLargura');
    const inputPlantaComprimento = document.getElementById('inputPlantaComprimento');
    const selectPlantaNorte = document.getElementById('selectPlantaNorte');
    const selectPlantaLocalModulos = document.getElementById('selectPlantaLocalModulos');
    const selectPlantaInversor = document.getElementById('selectPlantaInversor');
    const selectPlantaMedicao = document.getElementById('selectPlantaMedicao');
    const selectPlantaPoste = document.getElementById('selectPlantaPoste');
    const selectPlantaLadoRede = document.getElementById('selectPlantaLadoRede');
    const inputPlantaNumPoste = document.getElementById('inputPlantaNumPoste');
    const btnDownloadPlantaSvg = document.getElementById('btnDownloadPlantaSvg');
    const btnDownloadPlantaA2 = document.getElementById('btnDownloadPlantaA2');

    function getPlantaControlsData() {
        return {
            plantaTipoLote: selectPlantaLote ? selectPlantaLote.value : 'meio_quadra',
            plantaRuaLateral: inputPlantaRuaLateral ? inputPlantaRuaLateral.value : '',
            plantaLargura: inputPlantaLargura ? inputPlantaLargura.value : '',
            plantaComprimento: inputPlantaComprimento ? inputPlantaComprimento.value : '',
            plantaNorte: selectPlantaNorte ? selectPlantaNorte.value : '0',
            plantaLocalModulos: selectPlantaLocalModulos ? selectPlantaLocalModulos.value : 'telhado',
            plantaLadoInversor: selectPlantaInversor ? selectPlantaInversor.value : 'junto_medicao',
            plantaLadoMedicao: selectPlantaMedicao ? selectPlantaMedicao.value : 'direita',
            plantaLadoPoste: selectPlantaPoste ? selectPlantaPoste.value : 'direita',
            plantaLadoRede: selectPlantaLadoRede ? selectPlantaLadoRede.value : 'mesmo_lado',
            plantaNumPoste: inputPlantaNumPoste ? inputPlantaNumPoste.value : ''
        };
    }

    function syncPlantaControlsFromData(data) {
        const d = data || {};
        if (selectPlantaLote) selectPlantaLote.value = d.plantaTipoLote || 'meio_quadra';
        if (inputPlantaRuaLateral) inputPlantaRuaLateral.value = d.plantaRuaLateral || '';
        if (wrapPlantaRuaLateral && selectPlantaLote) {
            wrapPlantaRuaLateral.style.display = selectPlantaLote.value.startsWith('esquina') ? 'flex' : 'none';
        }
        if (inputPlantaLargura) inputPlantaLargura.value = d.plantaLargura || '';
        if (inputPlantaComprimento) inputPlantaComprimento.value = d.plantaComprimento || '';
        if (selectPlantaNorte) selectPlantaNorte.value = d.plantaNorte || '0';
        if (selectPlantaLocalModulos) selectPlantaLocalModulos.value = d.plantaLocalModulos || 'telhado';
        if (selectPlantaInversor) selectPlantaInversor.value = d.plantaLadoInversor || 'junto_medicao';
        if (selectPlantaMedicao) selectPlantaMedicao.value = d.plantaLadoMedicao || 'direita';
        if (selectPlantaPoste) selectPlantaPoste.value = d.plantaLadoPoste || d.plantaLadoMedicao || 'direita';
        if (selectPlantaLadoRede) selectPlantaLadoRede.value = d.plantaLadoRede || 'mesmo_lado';
        if (inputPlantaNumPoste) inputPlantaNumPoste.value = d.plantaNumPoste || '';
    }
    const btnPrintDocument = document.getElementById('btnPrintDocument');
    const btnSavePdfDocument = document.getElementById('btnSavePdfDocument');

    // Elementos do DOM - Modais
    const modalProjectName = document.getElementById('modalProjectName');
    const modalProjectNameTitle = document.getElementById('modalProjectNameTitle');
    const projectNameInput = document.getElementById('projectNameInput');
    const btnCloseProjectNameModal = document.getElementById('btnCloseProjectNameModal');
    const btnCancelProjectName = document.getElementById('btnCancelProjectName');
    const btnConfirmProjectName = document.getElementById('btnConfirmProjectName');

    const modalDeleteConfirm = document.getElementById('modalDeleteConfirm');
    const deleteProjectNameTarget = document.getElementById('deleteProjectNameTarget');
    const btnCloseDeleteModal = document.getElementById('btnCloseDeleteModal');
    const btnCancelDelete = document.getElementById('btnCancelDelete');
    const btnConfirmDelete = document.getElementById('btnConfirmDelete');

    // =========================================================================
    // NAVEGAÇÃO E GERENCIAMENTO DE TELAS
    // =========================================================================

    function switchView(targetView) {
        currentView = targetView;
        if (targetView === 'dashboard') {
            viewDashboard.classList.add('active');
            viewEditor.classList.remove('active');
            renderDashboard();
        } else {
            viewDashboard.classList.remove('active');
            viewEditor.classList.add('active');
            updateActiveProjectHeader();
            updatePreview();
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function openProject(id) {
        const project = ProjectStorage.getById(id);
        if (!project) {
            showToast('Projeto não encontrado!', 'error');
            return;
        }
        if (typeof populateCompanySelects === 'function') populateCompanySelects();
        syncPlantaControlsFromData(project.data);

        activeProjectId = project.id;
        ProjectStorage.setActiveId(project.id);

        // Preenche o formulário com os dados salvos
        setFormData(project.data);

        switchView('editor');
        showToast(`Projeto "${project.nome}" carregado`, 'success');
    }

    function getStatusConfig(status) {
        const s = String(status || '').trim();
        if (s.includes('Enviado')) {
            return {
                key: 'enviado',
                label: 'Enviado para Enel',
                icon: '📤',
                badgeClass: 'status-enviado',
                desc: 'Protocolado / Aguardando análise da distribuidora'
            };
        }
        if (s.includes('Aprovado')) {
            return {
                key: 'aprovado',
                label: 'Aprovado',
                icon: '✅',
                badgeClass: 'status-aprovado',
                desc: 'Parecer de Acesso favorável emitido'
            };
        }
        if (s.includes('Vistoria')) {
            return {
                key: 'vistoria',
                label: 'Vistoria Solicitada',
                icon: '🔍',
                badgeClass: 'status-vistoria',
                desc: 'Aguardando inspeção / troca de medidor'
            };
        }
        if (s.includes('Concluido') || s.includes('Concluído')) {
            return {
                key: 'concluido',
                label: 'Concluído',
                icon: '🏆',
                badgeClass: 'status-concluido',
                desc: 'Usina conectada e homologada'
            };
        }
        return {
            key: 'pendente',
            label: 'Envio Pendente',
            icon: '⏳',
            badgeClass: 'status-pendente',
            desc: 'Documentação em elaboração'
        };
    }

    function getPaymentConfig(status) {
        const s = String(status || '').trim().toLowerCase();
        if (s.includes('pago') && !s.includes('parcial') && !s.includes('pendente')) {
            return {
                key: 'pago',
                label: 'Pago',
                icon: '💰',
                badgeClass: 'pay-badge-pago',
                desc: 'Projeto quitado integralmente'
            };
        }
        if (s.includes('parcial')) {
            return {
                key: 'parcial',
                label: 'Parcial',
                icon: '🟡',
                badgeClass: 'pay-badge-parcial',
                desc: 'Pagamento parcial / entrada recebida'
            };
        }
        return {
            key: 'pendente',
            label: 'A Pagar',
            icon: '⏳',
            badgeClass: 'pay-badge-pendente',
            desc: 'Pagamento pendente'
        };
    }

    function updateActiveProjectHeader() {
        const project = ProjectStorage.getById(activeProjectId);
        if (!project) return;

        activeProjectTitle.textContent = project.nome || 'Projeto Sem Nome';

        const pot = project.data?.potenciaSistema || project.data?.potencia || '0';
        activeProjectPowerBadge.textContent = `${pot} kWp`;

        const uc = project.data?.uc ? `UC: ${project.data.uc}` : 'UC: Não informada';
        activeProjectUcBadge.textContent = uc;

        const status = project.data?.statusProjeto || 'Envio Pendente';
        const stCfg = getStatusConfig(status);
        if (activeProjectStatusBadge) {
            activeProjectStatusBadge.textContent = `${stCfg.icon} ${stCfg.label}`;
            activeProjectStatusBadge.className = `badge badge-status ${stCfg.badgeClass}`;
        }

        const payStatus = project.data?.statusPagamento || 'Pendente';
        const payCfg = getPaymentConfig(payStatus);
        if (activeProjectPaymentBadge) {
            activeProjectPaymentBadge.textContent = `${payCfg.icon} ${payCfg.label}`;
            activeProjectPaymentBadge.className = `badge badge-payment ${payCfg.badgeClass}`;
        }
    }

    // =========================================================================
    // RENDERIZAÇÃO DO DASHBOARD E CARDS DE PROJETOS
    // =========================================================================

    function parseCurrency(val) {
        if (!val) return 0;
        if (typeof val === 'number') return isNaN(val) ? 0 : val;
        let s = String(val).trim().replace(/[R$\s]/g, '');
        if (!s) return 0;
        if (s.includes(',') && s.includes('.')) {
            s = s.replace(/\./g, '').replace(',', '.');
        } else if (s.includes(',')) {
            s = s.replace(',', '.');
        }
        const num = parseFloat(s);
        return isNaN(num) ? 0 : num;
    }

    function calcularValorPadraoProjeto(data) {
        let totalKw = 0;
        if (typeof calcularPotenciaNominalInversor === 'function') {
            const calc = calcularPotenciaNominalInversor(data || {});
            totalKw = calc ? calc.totalKw : 0;
        } else {
            const invPot = parseFloat(String((data && data.inversorPotencia) || 0).replace(',', '.')) || 0;
            const invQtd = parseInt((data && data.inversorQtd) || 1, 10) || 1;
            totalKw = (invPot * invQtd) / 1000;
        }
        return totalKw > 10 ? '100,00' : '50,00';
    }

    function renderDashboard() {
        const allProjects = ProjectStorage.getAll();
        const allCompanies = (typeof CompanyStorage !== 'undefined') ? CompanyStorage.getAll() : [];
        const companyMap = {};
        allCompanies.forEach(c => { companyMap[c.id] = c; });

        // Contagem e resumo financeiro por empresa (sempre sobre todos os projetos)
        const companyStats = {};
        allCompanies.forEach(c => {
            companyStats[c.id] = { company: c, count: 0, recebido: 0, aReceber: 0 };
        });

        allProjects.forEach(p => {
            const empId = p.data?.empresaId || 'emp_nova_energy';
            if (!companyStats[empId]) {
                companyStats[empId] = {
                    company: { id: empId, nomeCurto: p.data?.empresaNome || 'Outra', cor: '#64748b' },
                    count: 0, recebido: 0, aReceber: 0
                };
            }
            companyStats[empId].count++;
            const payCfg = getPaymentConfig(p.data?.statusPagamento || 'Pendente');
            const valor = parseCurrency(p.data?.valorProjeto);
            if (payCfg.key === 'pago') {
                companyStats[empId].recebido += valor;
            } else if (payCfg.key === 'parcial') {
                companyStats[empId].recebido += valor * 0.5;
                companyStats[empId].aReceber += valor * 0.5;
            } else {
                companyStats[empId].aReceber += valor;
            }
        });

        // Renderiza barra de filtros de Empresa
        if (companyFiltersBar) {
            const btnsHtml = [
                `<button type="button" class="status-filter-btn ${selectedCompanyFilter === 'all' ? 'active' : ''}" data-company="all">🏢 Todas <span class="filter-count">${allProjects.length}</span></button>`
            ];
            Object.values(companyStats).forEach(st => {
                const isActive = selectedCompanyFilter === st.company.id;
                btnsHtml.push(`
                    <button type="button" class="status-filter-btn ${isActive ? 'active' : ''}" data-company="${st.company.id}">
                        <span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${st.company.cor || '#2563eb'};margin-right:4px;"></span>
                        ${escapeHTML(st.company.nomeCurto)}
                        <span class="filter-count">${st.count}</span>
                    </button>
                `);
            });
            companyFiltersBar.innerHTML = btnsHtml.join('');
            companyFiltersBar.querySelectorAll('button[data-company]').forEach(btn => {
                btn.addEventListener('click', () => {
                    selectedCompanyFilter = btn.getAttribute('data-company');
                    renderDashboard();
                });
            });
        }

        // Renderiza Resumo Financeiro por Empresa
        if (companySummaryContainer) {
            const cardsHtml = Object.values(companyStats).map(st => {
                const isSelected = selectedCompanyFilter === st.company.id;
                const recFmt = st.recebido.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
                const aRecFmt = st.aReceber.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
                return `
                    <div class="company-summary-card" data-company-card="${st.company.id}" style="background: #fff; border: ${isSelected ? '2px solid ' + (st.company.cor || '#2563eb') : '1px solid #e2e8f0'}; border-left: 4px solid ${st.company.cor || '#2563eb'}; border-radius: 8px; padding: 0.7rem 0.9rem; cursor: pointer; transition: box-shadow 0.15s; box-shadow: ${isSelected ? '0 2px 8px rgba(37,99,235,0.15)' : '0 1px 2px rgba(0,0,0,0.04)'};">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.4rem;">
                            <strong style="font-size: 0.9rem; color: #0f172a;">🏢 ${escapeHTML(st.company.nomeCurto)}</strong>
                            <span style="font-size: 0.75rem; background: #f1f5f9; color: #475569; padding: 2px 7px; border-radius: 99px; font-weight: 600;">${st.count} ${st.count === 1 ? 'proj.' : 'projs.'}</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; font-size: 0.8rem;">
                            <span style="color: #15803d; font-weight: 600;">✅ ${recFmt}</span>
                            <span style="color: #b45309; font-weight: 600;">⏳ ${aRecFmt}</span>
                        </div>
                    </div>
                `;
            }).join('');
            companySummaryContainer.innerHTML = cardsHtml;
            companySummaryContainer.querySelectorAll('[data-company-card]').forEach(card => {
                card.addEventListener('click', () => {
                    const cid = card.getAttribute('data-company-card');
                    selectedCompanyFilter = (selectedCompanyFilter === cid) ? 'all' : cid;
                    renderDashboard();
                });
            });
        }

        // Projetos do escopo da empresa selecionada (para KPIs e contadores de status/pagamento)
        const companyScopedProjects = selectedCompanyFilter === 'all'
            ? allProjects
            : allProjects.filter(p => (p.data?.empresaId || 'emp_nova_energy') === selectedCompanyFilter);

        // Atualiza KPIs e contadores de status do topo
        let totalPower = 0;
        let totalAReceber = 0;
        let totalRecebido = 0;

        const statusCounts = {
            all: companyScopedProjects.length,
            pendente: 0,
            enviado: 0,
            aprovado: 0,
            vistoria: 0,
            concluido: 0
        };
        const payCounts = {
            all: companyScopedProjects.length,
            pago: 0,
            pendente: 0,
            parcial: 0
        };

        companyScopedProjects.forEach(p => {
            const pot = parseFloat(p.data?.potenciaSistema || p.data?.potencia || 0);
            if (!isNaN(pot)) totalPower += pot;

            const stCfg = getStatusConfig(p.data?.statusProjeto || 'Envio Pendente');
            if (statusCounts[stCfg.key] !== undefined) {
                statusCounts[stCfg.key]++;
            }

            const payCfg = getPaymentConfig(p.data?.statusPagamento || 'Pendente');
            if (payCounts[payCfg.key] !== undefined) {
                payCounts[payCfg.key]++;
            }

            const valor = parseCurrency(p.data?.valorProjeto);
            if (payCfg.key === 'pago') {
                totalRecebido += valor;
            } else if (payCfg.key === 'parcial') {
                totalAReceber += valor * 0.5;
                totalRecebido += valor * 0.5;
            } else {
                totalAReceber += valor;
            }
        });

        metricTotalProjects.textContent = companyScopedProjects.length;
        metricTotalPower.textContent = `${totalPower.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kWp`;
        if (metricTotalAReceber) {
            metricTotalAReceber.textContent = totalAReceber.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
        }
        if (metricTotalRecebido) {
            metricTotalRecebido.textContent = totalRecebido.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
        }

        // Atualiza contadores visuais nos botões de filtro de processo
        const elCountAll = document.getElementById('countStatusAll');
        if (elCountAll) elCountAll.textContent = statusCounts.all;
        const elCountPendente = document.getElementById('countStatusPendente');
        if (elCountPendente) elCountPendente.textContent = statusCounts.pendente;
        const elCountEnviado = document.getElementById('countStatusEnviado');
        if (elCountEnviado) elCountEnviado.textContent = statusCounts.enviado;
        const elCountAprovado = document.getElementById('countStatusAprovado');
        if (elCountAprovado) elCountAprovado.textContent = statusCounts.aprovado;
        const elCountVistoria = document.getElementById('countStatusVistoria');
        if (elCountVistoria) elCountVistoria.textContent = statusCounts.vistoria;
        const elCountConcluido = document.getElementById('countStatusConcluido');
        if (elCountConcluido) elCountConcluido.textContent = statusCounts.concluido;

        // Atualiza contadores visuais nos botões de filtro de pagamento
        const elPayAll = document.getElementById('countPayAll');
        if (elPayAll) elPayAll.textContent = payCounts.all;
        const elPayPago = document.getElementById('countPayPago');
        if (elPayPago) elPayPago.textContent = payCounts.pago;
        const elPayPendente = document.getElementById('countPayPendente');
        if (elPayPendente) elPayPendente.textContent = payCounts.pendente;
        const elPayParcial = document.getElementById('countPayParcial');
        if (elPayParcial) elPayParcial.textContent = payCounts.parcial;

        // Filtragem por busca e por status selecionado
        const query = searchQuery.trim().toLowerCase();
        const filteredProjects = companyScopedProjects.filter(p => {
            const stCfg = getStatusConfig(p.data?.statusProjeto || 'Envio Pendente');
            if (selectedStatusFilter !== 'all' && stCfg.key !== selectedStatusFilter) {
                return false;
            }

            const payCfg = getPaymentConfig(p.data?.statusPagamento || 'Pendente');
            if (selectedPayFilter !== 'all' && payCfg.key !== selectedPayFilter) {
                return false;
            }

            if (!query) return true;
            const nome = (p.nome || '').toLowerCase();
            const cliente = (p.data?.clienteNome || '').toLowerCase();
            const cidade = (p.data?.cidade || '').toLowerCase();
            const uc = (p.data?.uc || '').toLowerCase();
            const pot = String(p.data?.potenciaSistema || '').toLowerCase();
            const solicitacao = String(p.data?.solicitacaoNumero || '').toLowerCase();
            const statusTxt = String(p.data?.statusProjeto || '').toLowerCase();
            const payTxt = String(p.data?.statusPagamento || '').toLowerCase();
            const valor = String(p.data?.valorProjeto || '').toLowerCase();
            const forma = String(p.data?.formaPagamento || '').toLowerCase();
            return nome.includes(query) || cliente.includes(query) || cidade.includes(query) || uc.includes(query) || pot.includes(query) || solicitacao.includes(query) || statusTxt.includes(query) || payTxt.includes(query) || valor.includes(query) || forma.includes(query);
        });

        projectCountBadge.textContent = `${filteredProjects.length} ${filteredProjects.length === 1 ? 'projeto' : 'projetos'}`;

        if (filteredProjects.length === 0) {
            projectsGrid.innerHTML = '';
            emptyProjectsState.style.display = 'block';
            const emptyMsg = document.getElementById('emptyStateMessage');
            if (query || selectedStatusFilter !== 'all' || selectedPayFilter !== 'all') {
                emptyMsg.textContent = `Nenhum projeto encontrado com os filtros atuais. Tente buscar outros termos ou alterar os filtros de status/pagamento.`;
            } else {
                emptyMsg.textContent = 'Você ainda não possui projetos salvos. Crie um novo projeto ou importe um backup em JSON para começar.';
            }
            return;
        }

        emptyProjectsState.style.display = 'none';

        projectsGrid.innerHTML = filteredProjects.map(proj => {
            const data = proj.data || {};
            const pot = data.potenciaSistema || data.potencia || '0';
            const cliente = data.clienteNome || 'Cliente não informado';
            const cidadeUf = data.cidade ? `${data.cidade}${data.cidadeDoc ? ' - ' + data.cidadeDoc.split('-')[1]?.trim() : ''}` : 'Endereço não informado';
            const conexao = data.tipoConexao || 'MONOFÁSICA';
            const modQtd = data.moduloQtd || (data.stringsQtd && data.modulosPorString ? data.stringsQtd * data.modulosPorString : '--');
            const invQtd = data.inversorQtd || 1;
            const invMod = data.inversorModelo || 'Inversor';
            const timeAgo = formatRelativeTime(proj.atualizadoEm);
            const stCfg = getStatusConfig(data.statusProjeto || 'Envio Pendente');
            const payCfg = getPaymentConfig(data.statusPagamento || 'Pendente');
            const solicitacaoNum = data.solicitacaoNumero ? String(data.solicitacaoNumero).trim() : '';
            const solicitacaoLink = data.solicitacaoLink ? String(data.solicitacaoLink).trim() : '';
            const valorProjeto = data.valorProjeto ? String(data.valorProjeto).trim() : '';
            const formaPagamento = data.formaPagamento ? String(data.formaPagamento).trim() : '';
            const empObj = companyMap[data.empresaId || 'emp_nova_energy'] || { nomeCurto: data.empresaNome || 'Nova Energy', cor: '#2563eb' };

            return `
                <div class="project-card" data-id="${proj.id}">
                    <div class="project-card-header">
                        <div class="project-card-title-box">
                            <div style="margin-bottom: 0.25rem;">
                                <span style="display: inline-flex; align-items: center; gap: 4px; font-size: 0.72rem; font-weight: 600; padding: 2px 8px; border-radius: 99px; background: ${empObj.cor}18; color: ${empObj.cor}; border: 1px solid ${empObj.cor}40;">
                                    <span style="width: 7px; height: 7px; border-radius: 50%; background: ${empObj.cor};"></span>
                                    ${escapeHTML(empObj.nomeCurto)}
                                </span>
                            </div>
                            <h3 class="project-card-title" title="${escapeHTML(proj.nome)}">${escapeHTML(proj.nome)}</h3>
                            <p class="project-card-client" title="${escapeHTML(cliente)}">👤 ${escapeHTML(cliente)}</p>
                        </div>
                        <div class="project-card-power-badge">⚡ ${pot} kWp</div>
                    </div>

                    <!-- Barra com Badges Interativos de Status da Homologação e Pagamento -->
                    <div class="project-card-status-bar" onclick="event.stopPropagation();">
                        <select class="card-quick-select project-card-status-badge ${stCfg.badgeClass}" data-id="${proj.id}" data-field="statusProjeto" title="Alterar status do processo na concessionária">
                            <option value="Envio Pendente" ${(data.statusProjeto || 'Envio Pendente') === 'Envio Pendente' ? 'selected' : ''}>⏳ Envio Pendente</option>
                            <option value="Enviado para Enel" ${data.statusProjeto === 'Enviado para Enel' ? 'selected' : ''}>📤 Enviado para Enel</option>
                            <option value="Aprovado" ${data.statusProjeto === 'Aprovado' ? 'selected' : ''}>✅ Aprovado</option>
                            <option value="Vistoria Solicitada" ${data.statusProjeto === 'Vistoria Solicitada' ? 'selected' : ''}>🔍 Vistoria Solicitada</option>
                            <option value="Concluido" ${data.statusProjeto === 'Concluido' ? 'selected' : ''}>🏆 Concluído</option>
                        </select>
                        <select class="card-quick-select project-card-payment-badge ${payCfg.badgeClass}" data-id="${proj.id}" data-field="statusPagamento" title="Alterar status de pagamento do projeto">
                            <option value="Pendente" ${payCfg.key === 'pendente' ? 'selected' : ''}>⏳ A Pagar</option>
                            <option value="Parcial" ${payCfg.key === 'parcial' ? 'selected' : ''}>🟡 Parcial</option>
                            <option value="Pago" ${payCfg.key === 'pago' ? 'selected' : ''}>💰 Pago</option>
                        </select>
                    </div>

                    <div class="project-card-body">
                        <div class="project-card-meta-row">
                            <span class="project-card-meta-label">Unidade Consumidora:</span>
                            <span class="project-card-meta-val">UC ${data.uc || '---'}</span>
                        </div>
                        <div class="project-card-meta-row">
                            <span class="project-card-meta-label">Conexão / Rede:</span>
                            <span class="project-card-meta-val">${conexao}</span>
                        </div>
                        <div class="project-card-meta-row">
                            <span class="project-card-meta-label">Localização:</span>
                            <span class="project-card-meta-val">${escapeHTML(cidadeUf)}</span>
                        </div>
                        <div class="project-card-meta-row">
                            <span class="project-card-meta-label">Equipamentos:</span>
                            <span class="project-card-meta-val">${modQtd} módulos | ${invQtd}x ${escapeHTML(invMod)}</span>
                        </div>
                        <div class="project-card-meta-row" style="background: #f0fdf4; border: 1px solid #bbf7d0; padding: 0.28rem 0.5rem; border-radius: 4px; margin: 0.15rem 0; display: flex; align-items: center; justify-content: space-between;">
                            <div>
                                <span class="project-card-meta-label" style="color: #166534; font-weight: 600;">Financeiro:</span>
                                <span class="project-card-meta-val" style="font-weight: 700; color: #15803d;">
                                    ${valorProjeto ? `R$ ${escapeHTML(valorProjeto)}` : '<span style="font-weight: 500; font-size: 0.78rem; color: #166534;">Não definido</span>'} 
                                    ${formaPagamento ? `<span style="font-weight: 500; font-size: 0.8rem; color: #166534;">(${escapeHTML(formaPagamento)})</span>` : ''}
                                </span>
                            </div>
                            ${payCfg.key !== 'pago' ? `
                            <button type="button" class="btn-quick-pay" data-action="quick-pay" data-id="${proj.id}" title="Marcar este projeto como Pago agora">
                                💰 Marcar Pago
                            </button>
                            ` : `
                            <span class="quick-pay-done" title="Projeto Quitado">✓ Quitado</span>
                            `}
                        </div>
                        ${solicitacaoNum ? `
                        <div class="project-card-meta-row" style="background: #f8fafc; padding: 0.2rem 0.4rem; border-radius: 4px; margin: 0.1rem 0;">
                            <span class="project-card-meta-label">Solicitação Enel:</span>
                            <span class="project-card-meta-val protocol-badge">#${escapeHTML(solicitacaoNum)}</span>
                        </div>
                        ` : ''}
                        ${solicitacaoLink ? `
                        <div class="project-card-meta-row">
                            <span class="project-card-meta-label">Acompanhamento:</span>
                            <span class="project-card-meta-val">
                                <a href="${escapeHTML(solicitacaoLink)}" target="_blank" rel="noopener noreferrer" class="link-acompanhamento-card" onclick="event.stopPropagation();" title="Abrir portal de acompanhamento">
                                    🔗 Acessar Portal Enel ↗
                                </a>
                            </span>
                        </div>
                        ` : ''}
                        <div class="project-card-meta-row" style="margin-top: 0.2rem; font-size: 0.78rem; opacity: 0.85;">
                            <span class="project-card-meta-label">Última edição:</span>
                            <span>${timeAgo}</span>
                        </div>
                    </div>

                    <div class="project-card-footer">
                        <div class="card-actions-left">
                            <button class="btn-card-action" data-action="duplicate" data-id="${proj.id}" title="Duplicar Projeto">📑</button>
                            <button class="btn-card-action" data-action="export" data-id="${proj.id}" title="Exportar JSON">💾</button>
                            <button class="btn-card-action danger" data-action="delete" data-id="${proj.id}" title="Excluir Projeto">🗑️</button>
                        </div>
                        <button class="btn btn-primary btn-card-open" data-action="open" data-id="${proj.id}">
                            Abrir Projeto →
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        // Event delegation para os botões dos cards
        projectsGrid.querySelectorAll('[data-action]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const action = btn.dataset.action;
                const id = btn.dataset.id;

                if (action === 'open') {
                    openProject(id);
                } else if (action === 'quick-pay') {
                    const proj = ProjectStorage.getById(id);
                    if (proj) {
                        proj.data = proj.data || {};
                        proj.data.statusPagamento = 'Pago';
                        if (!proj.data.dataPagamento) {
                            proj.data.dataPagamento = new Date().toISOString().split('T')[0];
                        }
                        ProjectStorage.save(proj);
                        renderDashboard();
                        showToast(`💰 Projeto "${proj.nome}" marcado como Pago!`, 'success');
                    }
                } else if (action === 'duplicate') {
                    const copy = ProjectStorage.duplicate(id);
                    if (copy) {
                        renderDashboard();
                        showToast(`Projeto duplicado como "${copy.nome}"`, 'success');
                    }
                } else if (action === 'export') {
                    ProjectStorage.exportProjectJSON(id);
                    showToast('Arquivo JSON gerado e baixado!', 'success');
                } else if (action === 'delete') {
                    const proj = ProjectStorage.getById(id);
                    if (proj) {
                        projectToDeleteId = id;
                        deleteProjectNameTarget.textContent = `"${proj.nome}"`;
                        modalDeleteConfirm.style.display = 'flex';
                    }
                }
            });
        });

        // Listeners para os selects rápidos de status e pagamento dentro dos cards
        projectsGrid.querySelectorAll('select.card-quick-select').forEach(sel => {
            sel.addEventListener('click', (e) => e.stopPropagation());
            sel.addEventListener('change', (e) => {
                e.stopPropagation();
                const id = sel.dataset.id;
                const field = sel.dataset.field;
                const newVal = sel.value;
                const proj = ProjectStorage.getById(id);
                if (!proj) return;
                proj.data = proj.data || {};
                proj.data[field] = newVal;
                if (field === 'statusPagamento' && newVal === 'Pago' && !proj.data.dataPagamento) {
                    proj.data.dataPagamento = new Date().toISOString().split('T')[0];
                }
                ProjectStorage.save(proj);
                renderDashboard();
                showToast(`✓ ${field === 'statusPagamento' ? 'Pagamento' : 'Status'} atualizado para "${newVal}"!`, 'success');
            });
        });
    }

    // =========================================================================
    // AUTO-SAVE E GERENCIAMENTO DE FORMULÁRIO
    // =========================================================================

    function handleFormChange(e) {
        if (!activeProjectId) return;

        // Atualiza valor padrão do projeto (R$ 50 até 10kW / R$ 100 acima de 10kW) quando potência do inversor mudar
        if (e && e.target && (e.target.name === 'inversorPotencia' || e.target.name === 'inversorQtd')) {
            const elValor = document.getElementById('inputValorProjeto');
            if (elValor) {
                const atual = elValor.value.trim();
                if (!atual || atual === '50,00' || atual === '100,00' || atual === '50' || atual === '100') {
                    const tmpData = getFormData();
                    elValor.value = calcularValorPadraoProjeto(tmpData);
                }
            }
        }

        // Atualiza status para 'Salvando...'
        autoSaveIndicator.textContent = '● Salvando...';
        autoSaveIndicator.style.color = '#fbbf24';

        clearTimeout(autoSaveTimeout);
        autoSaveTimeout = setTimeout(() => {
            const currentData = { ...getFormData(), ...getPlantaControlsData() };
            const project = ProjectStorage.getById(activeProjectId);

            if (project) {
                // Atualiza nome padrão se o projeto ainda tiver nome provisório e o cliente for digitado
                let projNome = project.nome;
                if ((!projNome || projNome.startsWith('Novo Projeto')) && currentData.clienteNome) {
                    projNome = `Projeto - ${currentData.clienteNome}`;
                    project.nome = projNome;
                }

                ProjectStorage.save({
                    id: activeProjectId,
                    nome: projNome,
                    data: currentData
                });

                autoSaveIndicator.textContent = '✓ Salvo no navegador';
                autoSaveIndicator.style.color = '#34d399';
                updateActiveProjectHeader();
            }
        }, 400);

        updatePreview();
    }

    if (docForm) {
        docForm.addEventListener('input', handleFormChange);
        docForm.addEventListener('change', handleFormChange);
    }

    // Conversor automático de Coordenadas Google Maps -> Padrão Enel Decimal + Prévia em GMS (Portal Enel)
    function formatDecimalCoordInput(dec) {
        const absStr = Math.abs(dec).toFixed(6);
        return dec < 0 ? `(-)${absStr}°` : `${absStr}°`;
    }

    function decimalToDMS(dec, isLat) {
        const abs = Math.abs(dec);
        const deg = Math.floor(abs);
        const minFloat = (abs - deg) * 60;
        const min = Math.floor(minFloat);
        const sec = ((minFloat - min) * 60).toFixed(1);
        const hemi = isLat ? (dec >= 0 ? 'N' : 'S') : (dec >= 0 ? 'E' : 'W');
        return `${dec < 0 ? '-' : ''}${deg}° ${String(min).padStart(2, '0')}' ${sec.padStart(4, '0')}" (${hemi})`;
    }

    function updateGmsPreviewFromInputs() {
        const box = document.getElementById('coordGmsPreview');
        const txt = document.getElementById('coordGmsText');
        if (!box || !txt || !docForm) return;
        const elLat = docForm.querySelector('input[name="latitude"]');
        const elLng = docForm.querySelector('input[name="longitude"]');
        const parseDec = (v) => {
            if (!v) return NaN;
            return parseFloat(String(v).replace(/\(-\)/g, '-').replace(/°/g, '').replace(',', '.').trim());
        };
        const latNum = parseDec(elLat && elLat.value);
        const lngNum = parseDec(elLng && elLng.value);
        if (!isNaN(latNum) && !isNaN(lngNum)) {
            txt.textContent = `Lat: ${decimalToDMS(latNum, true)}  |  Long: ${decimalToDMS(lngNum, false)}`;
            box.style.display = 'block';
        } else {
            box.style.display = 'none';
        }
    }

    const inputCoordGoogleMaps = document.getElementById('inputCoordGoogleMaps');
    if (inputCoordGoogleMaps && docForm) {
        inputCoordGoogleMaps.addEventListener('input', () => {
            const raw = inputCoordGoogleMaps.value.trim();
            const match = raw.match(/(-?\d+(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d+(?:[.,]\d+)?)/);
            if (!match) return;
            const latNum = parseFloat(match[1].replace(',', '.'));
            const lngNum = parseFloat(match[2].replace(',', '.'));
            if (isNaN(latNum) || isNaN(lngNum)) return;

            const elLat = docForm.querySelector('input[name="latitude"]');
            const elLng = docForm.querySelector('input[name="longitude"]');
            if (elLat) elLat.value = formatDecimalCoordInput(latNum);
            if (elLng) elLng.value = formatDecimalCoordInput(lngNum);
            updateGmsPreviewFromInputs();
            handleFormChange();
        });

        const elLat = docForm.querySelector('input[name="latitude"]');
        const elLng = docForm.querySelector('input[name="longitude"]');
        if (elLat) elLat.addEventListener('input', updateGmsPreviewFromInputs);
        if (elLng) elLng.addEventListener('input', updateGmsPreviewFromInputs);
    }

    // Botão rápido "Hoje" para Data do Projeto
    const btnDataProjetoHoje = document.getElementById('btnDataProjetoHoje');
    const inputDataProjeto = document.getElementById('inputDataProjeto');
    if (btnDataProjetoHoje && inputDataProjeto) {
        btnDataProjetoHoje.addEventListener('click', () => {
            const now = new Date();
            const y = now.getFullYear();
            const m = String(now.getMonth() + 1).padStart(2, '0');
            const d = String(now.getDate()).padStart(2, '0');
            inputDataProjeto.value = `${y}-${m}-${d}`;
            handleFormChange();
        });
    }

    // =========================================================================
    // UPLOAD, COMPRESSÃO E GESTÃO DE IMAGENS DO MEMORIAL
    // =========================================================================

    let currentUploadTargetField = null;
    const globalImageFileInput = document.getElementById('globalImageFileInput');

    function openImagePickerForField(fieldName) {
        currentUploadTargetField = fieldName;
        if (globalImageFileInput) {
            globalImageFileInput.value = '';
            globalImageFileInput.click();
        }
    }

    async function processAndSaveImage(file, fieldName) {
        if (!file || !fieldName) return;

        try {
            showToast('Otimizando imagem no navegador...', 'info');
            const compressedBase64 = await compressImage(file, 1280, 1280, 0.78);

            const input = document.getElementById(`input_${fieldName}`) || document.querySelector(`input[name="${fieldName}"]`);
            if (input) {
                input.value = compressedBase64;
            }

            // Atualiza preview no card da aba Imagens
            const currentData = { ...getFormData(), ...getPlantaControlsData() };
            currentData[fieldName] = compressedBase64;
            updateImageUploadPreviews(currentData);

            // Dispara salvamento no IndexedDB e atualização do documento
            handleFormChange();
            showToast('Imagem otimizada e salva com sucesso!', 'success');
        } catch (err) {
            console.error('Erro ao processar imagem:', err);
            showToast(err.message || 'Erro ao carregar a imagem.', 'error');
        }
    }

    function removeImageField(fieldName) {
        if (!fieldName) return;
        const input = document.getElementById(`input_${fieldName}`) || document.querySelector(`input[name="${fieldName}"]`);
        if (input) {
            input.value = '';
        }

        const currentData = getFormData();
        currentData[fieldName] = null;
        updateImageUploadPreviews(currentData);

        handleFormChange();
        showToast('Imagem removida.', 'info');
    }

    if (globalImageFileInput) {
        globalImageFileInput.addEventListener('change', async (e) => {
            const file = e.target.files && e.target.files[0];
            if (file && currentUploadTargetField) {
                await processAndSaveImage(file, currentUploadTargetField);
            }
        });
    }

    function setupImageUploadHandlers() {
        // Selecionar foto pelo botão da aba
        document.querySelectorAll('.image-upload-card .btn-select-image').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const card = btn.closest('.image-upload-card');
                const fieldName = card ? card.dataset.field : null;
                if (fieldName) openImagePickerForField(fieldName);
            });
        });

        // Remover foto pelo botão da aba
        document.querySelectorAll('.image-upload-card .btn-remove-image').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const card = btn.closest('.image-upload-card');
                const fieldName = card ? card.dataset.field : null;
                if (fieldName) removeImageField(fieldName);
            });
        });

        // Clique na área de dropzone da aba
        document.querySelectorAll('.image-upload-card .image-card-dropzone').forEach(dropzone => {
            const card = dropzone.closest('.image-upload-card');
            const fieldName = card ? card.dataset.field : null;

            dropzone.addEventListener('click', () => {
                if (fieldName) openImagePickerForField(fieldName);
            });

            dropzone.addEventListener('dragover', (e) => {
                e.preventDefault();
                dropzone.classList.add('drag-over');
            });

            dropzone.addEventListener('dragleave', () => {
                dropzone.classList.remove('drag-over');
            });

            dropzone.addEventListener('drop', async (e) => {
                e.preventDefault();
                dropzone.classList.remove('drag-over');
                const file = e.dataTransfer.files && e.dataTransfer.files[0];
                if (file && fieldName) {
                    await processAndSaveImage(file, fieldName);
                }
            });
        });
    }

    // Liga eventos interativos diretamente no corpo do Memorial Descritivo
    window.attachMemorialImageEvents = function () {
        const wrappers = document.querySelectorAll('.memorial-img-wrapper');
        wrappers.forEach(wrapper => {
            const fieldName = wrapper.dataset.field;
            if (!fieldName) return;

            // Clique no placeholder ou imagem
            wrapper.onclick = (e) => {
                if (e.target.closest('.btn-remove-img')) {
                    e.stopPropagation();
                    removeImageField(fieldName);
                    return;
                }
                openImagePickerForField(fieldName);
            };

            // Drag and drop direto sobre o placeholder do Memorial
            wrapper.ondragover = (e) => {
                e.preventDefault();
                wrapper.classList.add('drag-over-memorial');
            };

            wrapper.ondragleave = () => {
                wrapper.classList.remove('drag-over-memorial');
            };

            wrapper.ondrop = async (e) => {
                e.preventDefault();
                wrapper.classList.remove('drag-over-memorial');
                const file = e.dataTransfer.files && e.dataTransfer.files[0];
                if (file) {
                    await processAndSaveImage(file, fieldName);
                }
            };
        });
    };

    // =========================================================================
    // CONTROLE DE PRÉ-VISUALIZAÇÃO E DOCUMENTOS
    // =========================================================================

    function updateActiveDocButtons() {
        if (btnDiagrama) btnDiagrama.className = `btn ${activeDocType === 'diagrama' ? 'btn-primary' : 'btn-secondary'}`;
        if (btnMemorial) btnMemorial.className = `btn ${activeDocType === 'memorial' ? 'btn-primary' : 'btn-secondary'}`;
        if (btnFormulario) btnFormulario.className = `btn ${activeDocType === 'formulario' ? 'btn-primary' : 'btn-secondary'}`;
        if (btnPlanta) btnPlanta.className = `btn ${activeDocType === 'planta' ? 'btn-primary' : 'btn-secondary'}`;
    }

    function updatePreview() {
        const data = { ...getFormData(), ...getPlantaControlsData() };
        updateActiveDocButtons();

        const badgeForm = document.getElementById('formularioModeloBadge');
        if (plantaControlsBar) {
            plantaControlsBar.style.display = activeDocType === 'planta' ? 'flex' : 'none';
        }

        if (activeDocType === 'planta') {
            if (badgeForm) badgeForm.style.display = 'none';
            if (typeof gerarPlantaSituacaoA2 === 'function') {
                renderDocument(gerarPlantaSituacaoA2(data));
                if (typeof applyPlantaZoom === 'function') applyPlantaZoom();
            }
        } else if (activeDocType === 'memorial') {
            if (badgeForm) badgeForm.style.display = 'none';
            const memorialNavHTML = `
                <div class="prancha-selector-bar">
                    <strong style="font-size: 0.85rem; color: #333; margin-right: 0.4rem;">Modelo do Memorial:</strong>
                    <button class="btn btn-sm ${selectedMemorialModel === 'simplificado' ? 'btn-primary' : 'btn-secondary'}" data-memorial-model="simplificado">📋 Enel Simplificado (5 págs.)</button>
                    <button class="btn btn-sm ${selectedMemorialModel === 'completo' ? 'btn-primary' : 'btn-secondary'}" data-memorial-model="completo">📑 Técnico Completo (11 págs.)</button>
                </div>
            `;
            let memHtml = '';
            if (selectedMemorialModel === 'simplificado' && typeof gerarMemorialSimplificadoEnel === 'function') {
                memHtml = gerarMemorialSimplificadoEnel(data);
            } else if (typeof gerarMemorialDescritivo === 'function') {
                memHtml = gerarMemorialDescritivo(data);
            }
            renderDocument(memorialNavHTML + memHtml);
            document.querySelectorAll('.prancha-selector-bar button[data-memorial-model]').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    selectedMemorialModel = e.currentTarget.getAttribute('data-memorial-model');
                    updatePreview();
                });
            });
        } else if (activeDocType === 'formulario') {
            const calc = (typeof calcularPotenciaNominalInversor === 'function') ? calcularPotenciaNominalInversor(data) : null;
            const isSup = (typeof isFormularioSuperior10kW === 'function') ? isFormularioSuperior10kW(data, calc) : false;

            if (badgeForm && calc) {
                badgeForm.style.display = 'inline-flex';
                badgeForm.className = `badge-form-model ${isSup ? 'badge-form-sup' : 'badge-form-sub'}`;
                badgeForm.innerHTML = isSup
                    ? `⚡ Modelo: Superior a 10 kW (${calc.totalKwStr} kW) — ${selectedSup10Model.toUpperCase()}`
                    : `📋 Modelo: Até 10 kW (${calc.totalKwStr} kW)`;
            }

            if (isSup) {
                const supNavHTML = `
                    <div class="prancha-selector-bar">
                        <strong style="font-size: 0.85rem; color: #333; margin-right: 0.4rem;">Modelo (&gt; 10 kW):</strong>
                        <button class="btn btn-sm ${selectedSup10Model === 'rev05' ? 'btn-primary' : 'btn-secondary'}" data-sup10-model="rev05">📋 Anexo 3.B (REV05)</button>
                        <button class="btn btn-sm ${selectedSup10Model === 'rev17' ? 'btn-primary' : 'btn-secondary'}" data-sup10-model="rev17">📑 Anexo 1 (REV17)</button>
                    </div>
                `;
                const formHtml = (selectedSup10Model === 'rev17' && typeof gerarFormularioAcessoREV17 === 'function')
                    ? gerarFormularioAcessoREV17(data, calc)
                    : gerarFormularioAcessoSuperior10kW(data, calc);
                renderDocument(supNavHTML + formHtml);
                document.querySelectorAll('.prancha-selector-bar button[data-sup10-model]').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        selectedSup10Model = e.currentTarget.getAttribute('data-sup10-model');
                        updatePreview();
                    });
                });
            } else if (typeof gerarFormularioAcesso === 'function') {
                renderDocument(gerarFormularioAcesso(data));
            }
        } else {
            if (badgeForm) badgeForm.style.display = 'none';
            // Visão Diagrama Elétrico (Suporta Pranchas 01 a 06)
            let contentHTML = '';

            const navBarHTML = `
                <div class="prancha-selector-bar">
                    <strong style="font-size: 0.85rem; color: #333; margin-right: 0.4rem;">Pranchas do Projeto:</strong>
                    <button class="btn btn-sm ${selectedPrancha === 'all' ? 'btn-primary' : 'btn-secondary'}" data-prancha="all">Ver Todas (1 a 6)</button>
                    <button class="btn btn-sm ${selectedPrancha === '1' ? 'btn-primary' : 'btn-secondary'}" data-prancha="1">01/06 (Unifilar)</button>
                    <button class="btn btn-sm ${selectedPrancha === '2' ? 'btn-primary' : 'btn-secondary'}" data-prancha="2">02/06 (Situação)</button>
                    <button class="btn btn-sm ${selectedPrancha === '3' ? 'btn-primary' : 'btn-secondary'}" data-prancha="3">03/06 (Fixação)</button>
                    <button class="btn btn-sm ${selectedPrancha === '4' ? 'btn-primary' : 'btn-secondary'}" data-prancha="4">04/06 (Inversor)</button>
                    <button class="btn btn-sm ${selectedPrancha === '5' ? 'btn-primary' : 'btn-secondary'}" data-prancha="5">05/06 (Strings)</button>
                    <button class="btn btn-sm ${selectedPrancha === '6' ? 'btn-primary' : 'btn-secondary'}" data-prancha="6">06/06 (Multifilar QSS)</button>
                </div>
            `;

            if (selectedPrancha === '1' && typeof gerarPrancha1 === 'function') {
                contentHTML = gerarPrancha1(data);
            } else if (selectedPrancha === '2' && typeof gerarPrancha2 === 'function') {
                contentHTML = gerarPrancha2(data);
            } else if (selectedPrancha === '3' && typeof gerarPrancha3 === 'function') {
                contentHTML = gerarPrancha3(data);
            } else if (selectedPrancha === '4' && typeof gerarPrancha4 === 'function') {
                contentHTML = gerarPrancha4(data);
            } else if (selectedPrancha === '5' && typeof gerarPrancha5 === 'function') {
                contentHTML = gerarPrancha5(data);
            } else if (selectedPrancha === '6' && typeof gerarPrancha6 === 'function') {
                contentHTML = gerarPrancha6(data);
            } else if (typeof gerarTodasPranchas === 'function') {
                contentHTML = gerarTodasPranchas(data);
            } else if (typeof gerarDiagramaUnifilar === 'function') {
                contentHTML = gerarDiagramaUnifilar(data);
            } else {
                contentHTML = '<p class="empty-state">Função de geração do diagrama não encontrada.</p>';
            }

            renderDocument(navBarHTML + contentHTML);

            // Listeners para a barra de pranchas
            const pranchaBtns = document.querySelectorAll('.prancha-selector-bar button');
            pranchaBtns.forEach(b => {
                b.addEventListener('click', (e) => {
                    selectedPrancha = e.target.dataset.prancha;
                    updatePreview();
                });
            });
        }
    }

    // Botões seletores de documento
    if (btnDiagrama) {
        btnDiagrama.addEventListener('click', () => {
            activeDocType = 'diagrama';
            updatePreview();
        });
    }

    if (btnMemorial) {
        btnMemorial.addEventListener('click', () => {
            activeDocType = 'memorial';
            updatePreview();
        });
    }

    if (btnFormulario) {
        btnFormulario.addEventListener('click', () => {
            activeDocType = 'formulario';
            updatePreview();
        });
    }

    if (btnPlanta) {
        btnPlanta.addEventListener('click', () => {
            activeDocType = 'planta';
            updatePreview();
        });
    }

    const onPlantaControlChange = () => {
        if (wrapPlantaRuaLateral && selectPlantaLote) {
            wrapPlantaRuaLateral.style.display = selectPlantaLote.value.startsWith('esquina') ? 'flex' : 'none';
        }
        handleFormChange();
    };

    [selectPlantaLote, selectPlantaNorte, selectPlantaLocalModulos, selectPlantaInversor, selectPlantaMedicao, selectPlantaPoste, selectPlantaLadoRede]
        .forEach(el => { if (el) el.addEventListener('change', onPlantaControlChange); });

    [inputPlantaRuaLateral, inputPlantaLargura, inputPlantaComprimento, inputPlantaNumPoste]
        .forEach(el => { if (el) el.addEventListener('input', onPlantaControlChange); });

    if (btnDownloadPlantaSvg) {
        btnDownloadPlantaSvg.addEventListener('click', () => {
            const svgEl = document.getElementById('plantaSituacaoSvg');
            if (!svgEl) {
                showToast('Abra a Planta de Situação primeiro.', 'error');
                return;
            }
            const serializer = new XMLSerializer();
            const svgStr = '<?xml version="1.0" encoding="UTF-8"?>\n' + serializer.serializeToString(svgEl);
            const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
            const data = getFormData();
            const safeClient = (data.clienteNome || 'projeto').trim().replace(/[^a-zA-Z0-9_-]+/g, '_');
            ProjectStorage.downloadBlob(blob, `Planta_Situacao_A2_${safeClient}.svg`);
            showToast('Arquivo SVG vetorial baixado!', 'success');
        });
    }

    let plantaZoom = 100;
    const btnPlantaZoomIn = document.getElementById('btnPlantaZoomIn');
    const btnPlantaZoomOut = document.getElementById('btnPlantaZoomOut');
    const plantaZoomLabel = document.getElementById('plantaZoomLabel');

    function applyPlantaZoom() {
        const el = document.querySelector('#previewContainer .planta-a2-page');
        if (el) {
            el.style.width = `${plantaZoom}%`;
        }
        if (plantaZoomLabel) {
            plantaZoomLabel.textContent = `${plantaZoom}%`;
        }
    }

    if (btnPlantaZoomIn) {
        btnPlantaZoomIn.addEventListener('click', () => {
            plantaZoom = Math.min(200, plantaZoom + 25);
            applyPlantaZoom();
        });
    }
    if (btnPlantaZoomOut) {
        btnPlantaZoomOut.addEventListener('click', () => {
            plantaZoom = Math.max(75, plantaZoom - 25);
            applyPlantaZoom();
        });
    }

    if (btnDownloadPlantaA2) {
        btnDownloadPlantaA2.addEventListener('click', async () => {
            const pageEl = document.querySelector('#previewContainer .planta-a2-page');
            if (!pageEl) {
                showToast('Abra a Planta de Situação primeiro.', 'error');
                return;
            }
            if (typeof window.jspdf === 'undefined' || typeof html2canvas === 'undefined') {
                showToast('Bibliotecas de PDF não carregadas. Use Imprimir > Salvar como PDF (A2).', 'error');
                return;
            }
            const originalText = btnDownloadPlantaA2.innerHTML;
            btnDownloadPlantaA2.disabled = true;
            btnDownloadPlantaA2.innerHTML = '⏳ Gerando PDF A2...';
            try {
                const canvas = await html2canvas(pageEl, {
                    scale: 2.5,
                    useCORS: true,
                    backgroundColor: '#ffffff'
                });
                const imgData = canvas.toDataURL('image/png');
                const { jsPDF } = window.jspdf;
                const pdf = new jsPDF({
                    orientation: 'landscape',
                    unit: 'mm',
                    format: [594, 420] // Folha A2 paisagem (594mm x 420mm)
                });
                pdf.addImage(imgData, 'PNG', 0, 0, 594, 420, undefined, 'FAST');
                const data = getFormData();
                const safeClient = (data.clienteNome || 'projeto').trim().replace(/[^a-zA-Z0-9_-]+/g, '_');
                pdf.save(`Planta_Situacao_A2_${safeClient}.pdf`);
                showToast('PDF da Planta de Situação (Folha A2) baixado!', 'success');
            } catch (err) {
                console.error('Erro ao gerar PDF A2:', err);
                showToast('Erro ao gerar PDF A2. Tente novamente.', 'error');
            } finally {
                btnDownloadPlantaA2.disabled = false;
                btnDownloadPlantaA2.innerHTML = originalText;
            }
        });
    }

    // =========================================================================
    // MODAIS: CRIAR / RENOMEAR / EXCLUIR
    // =========================================================================

    function openProjectNameModal(mode = 'create') {
        modalMode = mode;
        if (mode === 'create') {
            modalProjectNameTitle.textContent = 'Novo Projeto Solar';
            projectNameInput.value = '';
            projectNameInput.placeholder = 'Ex: Residência Sr. Carlos - 8.5 kWp';
            btnConfirmProjectName.textContent = 'Criar e Abrir';
            if (newProjectCompanyGroup) newProjectCompanyGroup.style.display = 'block';
            if (typeof populateCompanySelects === 'function') populateCompanySelects();
        syncPlantaControlsFromData(project.data);
            if (newProjectCompanySelect && selectedCompanyFilter !== 'all') {
                newProjectCompanySelect.value = selectedCompanyFilter;
            }
        } else {
            const project = ProjectStorage.getById(activeProjectId);
            modalProjectNameTitle.textContent = 'Renomear Projeto';
            projectNameInput.value = project ? project.nome : '';
            btnConfirmProjectName.textContent = 'Salvar Nome';
            if (newProjectCompanyGroup) newProjectCompanyGroup.style.display = 'none';
        }
        modalProjectName.style.display = 'flex';
        setTimeout(() => projectNameInput.focus(), 50);
    }

    function closeProjectNameModal() {
        modalProjectName.style.display = 'none';
    }

    if (btnNewProject) btnNewProject.addEventListener('click', () => openProjectNameModal('create'));
    if (btnEmptyNewProject) btnEmptyNewProject.addEventListener('click', () => openProjectNameModal('create'));
    if (btnRenameProject) btnRenameProject.addEventListener('click', () => openProjectNameModal('rename'));
    if (btnCloseProjectNameModal) btnCloseProjectNameModal.addEventListener('click', closeProjectNameModal);
    if (btnCancelProjectName) btnCancelProjectName.addEventListener('click', closeProjectNameModal);

    if (btnConfirmProjectName) {
        btnConfirmProjectName.addEventListener('click', () => {
            const name = projectNameInput.value.trim();
            if (modalMode === 'create') {
                const chosenEmpId = (newProjectCompanySelect && newProjectCompanySelect.value) ? newProjectCompanySelect.value : 'emp_nova_energy';
                const emp = (typeof CompanyStorage !== 'undefined') ? CompanyStorage.getById(chosenEmpId) : null;
                const newProject = ProjectStorage.create(name || 'Novo Projeto Solar');
                if (emp && newProject && newProject.data) {
                    newProject.data.empresaId = emp.id;
                    newProject.data.empresaNome = emp.empresaNome || '';
                    newProject.data.empresaCnpj = emp.empresaCnpj || '';
                    newProject.data.cidadeDoc = emp.cidadeDoc || '';
                    newProject.data.empresaEndereco = emp.empresaEndereco || '';
                    newProject.data.tecnicoNome = emp.tecnicoNome || '';
                    newProject.data.tecnicoCpf = emp.tecnicoCpf || '';
                    newProject.data.tecnicoRegistro = emp.tecnicoRegistro || '';
                    newProject.data.logoEmpresa = emp.logoEmpresa || null;
                }
                if (newProject && newProject.data) {
                    newProject.data.valorProjeto = calcularValorPadraoProjeto(newProject.data);
                    ProjectStorage.save(newProject);
                }
                closeProjectNameModal();
                openProject(newProject.id);
                showToast('Novo projeto criado!', 'success');
            } else {
                if (activeProjectId && name) {
                    const project = ProjectStorage.getById(activeProjectId);
                    if (project) {
                        project.nome = name;
                        ProjectStorage.save(project);
                        updateActiveProjectHeader();
                        showToast('Nome do projeto atualizado!', 'success');
                    }
                }
                closeProjectNameModal();
            }
        });
    }

    if (projectNameInput) {
        projectNameInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                btnConfirmProjectName.click();
            } else if (e.key === 'Escape') {
                closeProjectNameModal();
            }
        });
    }

    // Modal de Exclusão
    function closeDeleteModal() {
        modalDeleteConfirm.style.display = 'none';
        projectToDeleteId = null;
    }

    if (btnCloseDeleteModal) btnCloseDeleteModal.addEventListener('click', closeDeleteModal);
    if (btnCancelDelete) btnCancelDelete.addEventListener('click', closeDeleteModal);

    if (btnConfirmDelete) {
        btnConfirmDelete.addEventListener('click', () => {
            if (projectToDeleteId) {
                ProjectStorage.delete(projectToDeleteId);
                closeDeleteModal();
                renderDashboard();
                showToast('Projeto excluído com sucesso.', 'success');
            }
        });
    }

    // =========================================================================
    // IMPORTAÇÃO E EXPORTAÇÃO JSON
    // =========================================================================

    if (btnImportJson && importFileInput) {
        btnImportJson.addEventListener('click', () => {
            importFileInput.value = '';
            importFileInput.click();
        });

        importFileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (evt) => {
                const content = evt.target.result;
                const res = ProjectStorage.importFromJSON(content);
                if (res.success) {
                    renderDashboard();
                    showToast(`Importação concluída! ${res.count} projeto(s) adicionado(s).`, 'success');
                } else {
                    showToast(res.message || 'Falha ao importar arquivo JSON.', 'error');
                }
            };
            reader.readAsText(file);
        });
    }

    if (btnExportAll) {
        btnExportAll.addEventListener('click', () => {
            ProjectStorage.exportAllBackup();
            showToast('Backup completo de projetos baixado com sucesso!', 'success');
        });
    }

    function triggerDocumentPrint() {
        const project = ProjectStorage.getById(activeProjectId);
        const projName = project ? (project.nome || 'Projeto_Solar') : 'Projeto_Solar';

        let docName = 'Diagrama_Unifilar';
        if (activeDocType === 'memorial') docName = 'Memorial_Descritivo';
        if (activeDocType === 'formulario') {
            const currentData = { ...getFormData(), ...getPlantaControlsData() };
            const isSup = typeof isFormularioSuperior10kW === 'function' ? isFormularioSuperior10kW(currentData) : false;
            docName = isSup ? 'Formulario_Acesso_Superior_10kW' : 'Formulario_Acesso_Ate_10kW';
        }

        const originalTitle = document.title;
        const printTitle = `${projName} - ${docName}`.replace(/[/\\?%*:|"<>]/g, '_');
        document.title = printTitle;

        window.print();

        setTimeout(() => {
            document.title = originalTitle;
        }, 1200);
    }

    async function exportDirectPDF() {
        const project = ProjectStorage.getById(activeProjectId);
        const projName = project ? (project.nome || 'Projeto_Solar') : 'Projeto_Solar';

        let docName = 'Diagrama_Unifilar';
        let isLandscape = false;

        if (activeDocType === 'memorial') {
            docName = 'Memorial_Descritivo';
            isLandscape = false;
        } else if (activeDocType === 'formulario') {
            const currentData = { ...getFormData(), ...getPlantaControlsData() };
            const isSup = typeof isFormularioSuperior10kW === 'function' ? isFormularioSuperior10kW(currentData) : false;
            docName = isSup ? 'Formulario_Acesso_Superior_10kW' : 'Formulario_Acesso_Ate_10kW';
            isLandscape = false;
        } else {
            docName = 'Diagrama_Unifilar';
            isLandscape = false; // Vertical (Retrato A4)
        }

        const filename = `${projName} - ${docName}.pdf`.replace(/[/\\?%*:|"<>]/g, '_');
        const previewContainer = document.getElementById('previewContainer');
        if (!previewContainer) return;

        // Identifica as páginas a serem renderizadas de forma individual
        let pagesToRender = [];
        if (activeDocType === 'memorial') {
            pagesToRender = Array.from(previewContainer.querySelectorAll('.doc-page.memorial-page'));
        } else if (activeDocType === 'formulario') {
            pagesToRender = Array.from(previewContainer.querySelectorAll('.doc-page.form-ugd-page'));
        } else {
            pagesToRender = Array.from(previewContainer.querySelectorAll('.diagrama-container'));
        }

        if (pagesToRender.length === 0) {
            showToast('Nenhum documento encontrado para exportar.', 'error');
            return;
        }

        // Verifica disponibilidade do jsPDF e html2canvas
        const hasJsPDF = window.jspdf && window.jspdf.jsPDF;
        const hasHtml2Canvas = typeof window.html2canvas === 'function';

        if (!hasJsPDF || !hasHtml2Canvas) {
            triggerDocumentPrint();
            return;
        }

        showToast(`Gerando PDF "${filename}"... Aguarde.`, 'info');

        if (btnSavePdfDocument) {
            btnSavePdfDocument.disabled = true;
            btnSavePdfDocument.innerHTML = '<span class="btn-icon">⏳</span> Gerando...';
        }

        // Ativa o modo de exportação limpo no container
        previewContainer.classList.add('exporting-pdf');

        try {
            const { jsPDF } = window.jspdf;
            const orientation = isLandscape ? 'landscape' : 'portrait';
            const pdf = new jsPDF({
                orientation: orientation,
                unit: 'mm',
                format: 'a4',
                compress: true
            });

            const targetWidthMm = isLandscape ? 297 : 210;
            const targetHeightMm = isLandscape ? 210 : 297;

            // Função auxiliar: renderiza SVG diretamente para canvas (mais confiável que html2canvas)
            function svgToCanvas(svgElement, scale) {
                return new Promise((resolve, reject) => {
                    try {
                        const svgClone = svgElement.cloneNode(true);
                        // Garante que o SVG tenha dimensões explícitas
                        const viewBox = svgClone.getAttribute('viewBox');
                        let svgW = parseFloat(svgClone.getAttribute('width')) || 1080;
                        let svgH = parseFloat(svgClone.getAttribute('height')) || 900;
                        if (viewBox && (!svgClone.getAttribute('width') || !svgClone.getAttribute('height'))) {
                            const parts = viewBox.split(/[\s,]+/);
                            svgW = parseFloat(parts[2]) || svgW;
                            svgH = parseFloat(parts[3]) || svgH;
                        }
                        svgClone.setAttribute('width', svgW);
                        svgClone.setAttribute('height', svgH);
                        svgClone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
                        svgClone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');

                        // Incorpora estilos computados inline para garantir renderização fiel
                        const allElems = svgClone.querySelectorAll('*');
                        const originalElems = svgElement.querySelectorAll('*');
                        allElems.forEach((el, idx) => {
                            if (originalElems[idx]) {
                                const cs = window.getComputedStyle(originalElems[idx]);
                                if (cs.fontFamily) el.style.fontFamily = cs.fontFamily;
                                if (cs.fontSize) el.style.fontSize = cs.fontSize;
                                if (cs.fontWeight) el.style.fontWeight = cs.fontWeight;
                            }
                        });

                        const serializer = new XMLSerializer();
                        let svgString = serializer.serializeToString(svgClone);

                        // Corrige problemas comuns de serialização
                        if (!svgString.match(/xmlns=\"/)) {
                            svgString = svgString.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
                        }

                        const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
                        const url = URL.createObjectURL(blob);
                        const img = new Image();
                        img.onload = () => {
                            const canvas = document.createElement('canvas');
                            canvas.width = svgW * scale;
                            canvas.height = svgH * scale;
                            const ctx = canvas.getContext('2d');
                            ctx.fillStyle = '#ffffff';
                            ctx.fillRect(0, 0, canvas.width, canvas.height);
                            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                            URL.revokeObjectURL(url);
                            resolve(canvas);
                        };
                        img.onerror = (err) => {
                            URL.revokeObjectURL(url);
                            reject(err);
                        };
                        img.src = url;
                    } catch (e) {
                        reject(e);
                    }
                });
            }

            for (let i = 0; i < pagesToRender.length; i++) {
                const pageElem = pagesToRender[i];

                if (pagesToRender.length > 1 && btnSavePdfDocument) {
                    btnSavePdfDocument.innerHTML = `<span class="btn-icon">⏳</span> Pág. ${i + 1}/${pagesToRender.length}...`;
                }

                // Rola para a página/prancha atual e aguarda renderização completa
                try {
                    pageElem.scrollIntoView({ block: 'start', inline: 'nearest' });
                } catch (e) { }
                await new Promise(r => setTimeout(r, 200));

                let canvas;
                const svgElem = pageElem.querySelector('svg.diagrama-svg');

                if (svgElem && activeDocType === 'diagrama') {
                    // Para diagramas SVG: serialização nativa (muito mais confiável)
                    try {
                        canvas = await svgToCanvas(svgElem, 3);
                    } catch (svgErr) {
                        console.warn('SVG nativo falhou, usando html2canvas como fallback:', svgErr);
                        canvas = await html2canvas(pageElem, {
                            scale: 2, useCORS: true, allowTaint: true,
                            logging: false, backgroundColor: '#ffffff',
                            scrollX: 0, scrollY: 0
                        });
                    }
                } else {
                    // Para páginas não-SVG (memorial, formulário): html2canvas
                    canvas = await html2canvas(pageElem, {
                        scale: 2,
                        useCORS: true,
                        allowTaint: true,
                        logging: false,
                        backgroundColor: '#ffffff',
                        scrollX: 0,
                        scrollY: 0
                    });
                }

                const imgData = canvas.toDataURL('image/jpeg', 0.98);
                const imgRatio = canvas.width / canvas.height;
                const marginMm = (activeDocType === 'diagrama') ? 12 : 0;
                const usableWidthMm = targetWidthMm - (marginMm * 2);
                const usableHeightMm = targetHeightMm - (marginMm * 2);

                let renderWidth = usableWidthMm;
                let renderHeight = usableHeightMm;
                let offsetX = marginMm;
                let offsetY = marginMm;

                if (Math.abs(imgRatio - (usableWidthMm / usableHeightMm)) > 0.02) {
                    if (imgRatio > (usableWidthMm / usableHeightMm)) {
                        renderWidth = usableWidthMm;
                        renderHeight = usableWidthMm / imgRatio;
                        offsetX = (targetWidthMm - renderWidth) / 2;
                        offsetY = (targetHeightMm - renderHeight) / 2;
                    } else {
                        renderHeight = usableHeightMm;
                        renderWidth = usableHeightMm * imgRatio;
                        offsetX = (targetWidthMm - renderWidth) / 2;
                        offsetY = (targetHeightMm - renderHeight) / 2;
                    }
                } else {
                    offsetX = (targetWidthMm - renderWidth) / 2;
                    offsetY = (targetHeightMm - renderHeight) / 2;
                }

                if (i > 0) {
                    pdf.addPage('a4', orientation);
                }

                pdf.addImage(imgData, 'JPEG', offsetX, offsetY, renderWidth, renderHeight, undefined, 'FAST');
            }

            pdf.save(filename);
            showToast(`Arquivo "${filename}" baixado com sucesso!`, 'success');
        } catch (err) {
            console.error('Erro ao gerar PDF página a página:', err);
            showToast('Falha na geração direta. Abrindo janela de impressão...', 'error');
            triggerDocumentPrint();
        } finally {
            previewContainer.classList.remove('exporting-pdf');
            try { window.scrollTo(0, 0); } catch (e) { }
            if (btnSavePdfDocument) {
                btnSavePdfDocument.disabled = false;
                btnSavePdfDocument.innerHTML = '<span class="btn-icon">📄</span> Salvar PDF';
            }
        }
    }

    if (btnPrintDocument) {
        btnPrintDocument.addEventListener('click', () => {
            triggerDocumentPrint();
        });
    }

    /*
    if (btnSavePdfDocument) {
        btnSavePdfDocument.addEventListener('click', () => {
            exportDirectPDF();
        });
    }
    */

    if (btnBackToDashboard) {
        btnBackToDashboard.addEventListener('click', () => {
            switchView('dashboard');
        });
    }

    // Busca em tempo real
    if (searchProjectsInput) {
        searchProjectsInput.addEventListener('input', (e) => {
            searchQuery = e.target.value;
            renderDashboard();
        });
    }

    // Filtros rápidos por status na listagem
    if (statusFiltersBar) {
        statusFiltersBar.addEventListener('click', (e) => {
            const btn = e.target.closest('.status-filter-btn');
            if (!btn) return;
            statusFiltersBar.querySelectorAll('.status-filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            selectedStatusFilter = btn.dataset.status || 'all';
            renderDashboard();
        });
    }

    // Filtros rápidos por status de pagamento na listagem
    if (paymentFiltersBar) {
        paymentFiltersBar.addEventListener('click', (e) => {
            const btn = e.target.closest('.pay-filter-btn');
            if (!btn) return;
            paymentFiltersBar.querySelectorAll('.pay-filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            selectedPayFilter = btn.dataset.pay || 'all';
            renderDashboard();
        });
    }

    // Listener imediato no select de pagamento do editor
    const selectStatusPagamento = document.getElementById('selectStatusPagamento');
    if (selectStatusPagamento) {
        selectStatusPagamento.addEventListener('change', () => {
            const payCfg = getPaymentConfig(selectStatusPagamento.value);
            if (activeProjectPaymentBadge) {
                activeProjectPaymentBadge.textContent = `${payCfg.icon} ${payCfg.label}`;
                activeProjectPaymentBadge.className = `badge badge-payment ${payCfg.badgeClass}`;
            }
        });
    }

    // Botão de teste para abrir link de acompanhamento no navegador
    if (btnTestSolicitacaoLink) {
        btnTestSolicitacaoLink.addEventListener('click', () => {
            const input = document.getElementById('inputSolicitacaoLink');
            const url = input ? input.value.trim() : '';
            if (url) {
                const finalUrl = (url.startsWith('http://') || url.startsWith('https://')) ? url : `https://${url}`;
                window.open(finalUrl, '_blank', 'noopener,noreferrer');
            } else {
                showToast('Informe o link de acompanhamento primeiro.', 'warning');
            }
        });
    }

    // =========================================================================
    // HELPERS: TOAST NOTIFICATIONS & ESCAPE
    // =========================================================================

    function showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;

        let icon = 'ℹ️';
        if (type === 'success') icon = '✅';
        if (type === 'error') icon = '❌';

        toast.innerHTML = `<span>${icon}</span> <span>${escapeHTML(message)}</span>`;
        container.appendChild(toast);

        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 3000);
    }

    function escapeHTML(str) {
        if (str === undefined || str === null) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    // =========================================================================
    // GERENCIAMENTO DE EMPRESAS PARCEIRAS (CADASTRO E SELEÇÃO)
    // =========================================================================

    const modalManageCompanies = document.getElementById('modalManageCompanies');
    const btnManageCompanies = document.getElementById('btnManageCompanies');
    const btnOpenCompaniesFromEditor = document.getElementById('btnOpenCompaniesFromEditor');
    const btnCloseCompaniesModal = document.getElementById('btnCloseCompaniesModal');
    const btnCloseCompaniesFooter = document.getElementById('btnCloseCompaniesFooter');
    const companiesListContainer = document.getElementById('companiesListContainer');
    const btnNewCompanyForm = document.getElementById('btnNewCompanyForm');
    const companyForm = document.getElementById('companyForm');
    const companyFormTitle = document.getElementById('companyFormTitle');
    const btnCancelCompanyForm = document.getElementById('btnCancelCompanyForm');
    const compLogoInput = document.getElementById('compLogoInput');
    const compLogoPreview = document.getElementById('compLogoPreview');
    const btnCompSelectLogo = document.getElementById('btnCompSelectLogo');
    const btnCompRemoveLogo = document.getElementById('btnCompRemoveLogo');
    let currentCompLogoBase64 = null;

    function populateCompanySelects() {
        if (typeof CompanyStorage === 'undefined') return;
        const companies = CompanyStorage.getAll();
        const optionsHtml = companies.map(c =>
            `<option value="${c.id}">${escapeHTML(c.nomeCurto)} — ${escapeHTML(c.empresaNome)}</option>`
        ).join('');

        if (selectEmpresaProjeto) {
            const prev = selectEmpresaProjeto.value;
            selectEmpresaProjeto.innerHTML = optionsHtml;
            if (prev && companies.some(c => c.id === prev)) selectEmpresaProjeto.value = prev;
        }
        if (newProjectCompanySelect) {
            const prev = newProjectCompanySelect.value;
            newProjectCompanySelect.innerHTML = optionsHtml;
            if (prev && companies.some(c => c.id === prev)) newProjectCompanySelect.value = prev;
        }
    }

    function applyCompanyToForm(companyId) {
        if (typeof CompanyStorage === 'undefined' || !docForm) return;
        const emp = CompanyStorage.getById(companyId);
        if (!emp) return;

        const map = {
            empresaNome: emp.empresaNome || '',
            empresaCnpj: emp.empresaCnpj || '',
            cidadeDoc: emp.cidadeDoc || '',
            empresaEndereco: emp.empresaEndereco || '',
            tecnicoNome: emp.tecnicoNome || '',
            tecnicoCpf: emp.tecnicoCpf || '',
            tecnicoRegistro: emp.tecnicoRegistro || '',
            logoEmpresa: emp.logoEmpresa || ''
        };

        Object.keys(map).forEach(k => {
            const el = docForm.querySelector(`[name="${k}"]`);
            if (el) el.value = map[k];
        });

        updateImageUploadPreviews(getFormData());
        handleFormChange();
        showToast(`Dados da empresa "${emp.nomeCurto}" aplicados ao projeto!`, 'success');
    }

    if (selectEmpresaProjeto) {
        selectEmpresaProjeto.addEventListener('change', (e) => {
            applyCompanyToForm(e.target.value);
        });
    }

    function renderCompaniesList() {
        if (!companiesListContainer || typeof CompanyStorage === 'undefined') return;
        const companies = CompanyStorage.getAll();
        companiesListContainer.innerHTML = companies.map(c => `
            <div style="display:flex; align-items:center; justify-content:space-between; gap:0.75rem; padding:0.6rem 0.75rem; background:#fff; border:1px solid #e2e8f0; border-left: 4px solid ${c.cor || '#2563eb'}; border-radius:6px;">
                <div style="min-width:0;">
                    <div style="font-weight:700; font-size:0.9rem; color:#0f172a;">
                        ${escapeHTML(c.nomeCurto)}
                        <span style="font-weight:400; font-size:0.8rem; color:#64748b;">(${escapeHTML(c.empresaNome)})</span>
                    </div>
                    <div style="font-size:0.78rem; color:#475569;">
                        CNPJ: ${escapeHTML(c.empresaCnpj || '---')} | Téc.: ${escapeHTML(c.tecnicoNome || '---')} ${c.logoEmpresa ? '| 🖼️ Com Logo' : ''}
                    </div>
                </div>
                <div style="display:flex; gap:0.35rem; flex-shrink:0;">
                    <button type="button" class="btn btn-sm btn-secondary btn-edit-company" data-id="${c.id}">✏️ Editar</button>
                    ${companies.length > 1 ? `<button type="button" class="btn btn-sm btn-danger btn-del-company" data-id="${c.id}">🗑️</button>` : ''}
                </div>
            </div>
        `).join('');

        companiesListContainer.querySelectorAll('.btn-edit-company').forEach(btn => {
            btn.addEventListener('click', () => openCompanyForm(btn.getAttribute('data-id')));
        });
        companiesListContainer.querySelectorAll('.btn-del-company').forEach(btn => {
            btn.addEventListener('click', () => {
                const cid = btn.getAttribute('data-id');
                if (confirm('Deseja realmente excluir esta empresa? Os projetos já criados continuarão salvos.')) {
                    CompanyStorage.delete(cid);
                    if (selectedCompanyFilter === cid) selectedCompanyFilter = 'all';
                    renderCompaniesList();
                    populateCompanySelects();
                    renderDashboard();
                    showToast('Empresa removida.', 'info');
                }
            });
        });
    }

    function openCompanyForm(companyId = null) {
        if (!companyForm) return;
        const emp = companyId ? CompanyStorage.getById(companyId) : null;
        companyFormTitle.textContent = emp ? `Editar Empresa: ${emp.nomeCurto}` : 'Cadastrar Nova Empresa';
        document.getElementById('compId').value = emp ? emp.id : '';
        document.getElementById('compNomeCurto').value = emp ? (emp.nomeCurto || '') : '';
        document.getElementById('compCor').value = emp ? (emp.cor || '#2563eb') : '#10b981';
        document.getElementById('compEmpresaNome').value = emp ? (emp.empresaNome || '') : '';
        document.getElementById('compEmpresaCnpj').value = emp ? (emp.empresaCnpj || '') : '';
        document.getElementById('compCidadeDoc').value = emp ? (emp.cidadeDoc || '') : 'Pacajus - CE';
        document.getElementById('compEmpresaEndereco').value = emp ? (emp.empresaEndereco || '') : '';
        document.getElementById('compTecnicoNome').value = emp ? (emp.tecnicoNome || '') : 'TEC. JESUS ITHALO';
        document.getElementById('compTecnicoCpf').value = emp ? (emp.tecnicoCpf || '') : '104.152.573-79';
        document.getElementById('compTecnicoRegistro').value = emp ? (emp.tecnicoRegistro || '') : '2605536652';

        currentCompLogoBase64 = emp ? (emp.logoEmpresa || null) : null;
        if (currentCompLogoBase64 && compLogoPreview) {
            compLogoPreview.src = currentCompLogoBase64;
            compLogoPreview.style.display = 'block';
            if (btnCompRemoveLogo) btnCompRemoveLogo.style.display = 'inline-flex';
        } else if (compLogoPreview) {
            compLogoPreview.src = '';
            compLogoPreview.style.display = 'none';
            if (btnCompRemoveLogo) btnCompRemoveLogo.style.display = 'none';
        }

        companyForm.style.display = 'block';
    }

    function openCompaniesModal() {
        if (!modalManageCompanies) return;
        renderCompaniesList();
        if (companyForm) companyForm.style.display = 'none';
        modalManageCompanies.style.display = 'flex';
    }

    function closeCompaniesModal() {
        if (modalManageCompanies) modalManageCompanies.style.display = 'none';
    }

    if (btnManageCompanies) btnManageCompanies.addEventListener('click', openCompaniesModal);
    if (btnOpenCompaniesFromEditor) btnOpenCompaniesFromEditor.addEventListener('click', openCompaniesModal);
    if (btnCloseCompaniesModal) btnCloseCompaniesModal.addEventListener('click', closeCompaniesModal);
    if (btnCloseCompaniesFooter) btnCloseCompaniesFooter.addEventListener('click', closeCompaniesModal);
    if (btnNewCompanyForm) btnNewCompanyForm.addEventListener('click', () => openCompanyForm(null));
    if (btnCancelCompanyForm) btnCancelCompanyForm.addEventListener('click', () => { if (companyForm) companyForm.style.display = 'none'; });

    if (btnCompSelectLogo && compLogoInput) {
        btnCompSelectLogo.addEventListener('click', () => { compLogoInput.value = ''; compLogoInput.click(); });
        compLogoInput.addEventListener('change', (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                currentCompLogoBase64 = ev.target.result;
                if (compLogoPreview) {
                    compLogoPreview.src = currentCompLogoBase64;
                    compLogoPreview.style.display = 'block';
                }
                if (btnCompRemoveLogo) btnCompRemoveLogo.style.display = 'inline-flex';
            };
            reader.readAsDataURL(file);
        });
    }

    if (btnCompRemoveLogo) {
        btnCompRemoveLogo.addEventListener('click', () => {
            currentCompLogoBase64 = null;
            if (compLogoPreview) { compLogoPreview.src = ''; compLogoPreview.style.display = 'none'; }
            btnCompRemoveLogo.style.display = 'none';
        });
    }

    if (companyForm) {
        companyForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const saved = CompanyStorage.save({
                id: document.getElementById('compId').value || undefined,
                nomeCurto: document.getElementById('compNomeCurto').value,
                cor: document.getElementById('compCor').value,
                empresaNome: document.getElementById('compEmpresaNome').value,
                empresaCnpj: document.getElementById('compEmpresaCnpj').value,
                cidadeDoc: document.getElementById('compCidadeDoc').value,
                empresaEndereco: document.getElementById('compEmpresaEndereco').value,
                tecnicoNome: document.getElementById('compTecnicoNome').value,
                tecnicoCpf: document.getElementById('compTecnicoCpf').value,
                tecnicoRegistro: document.getElementById('compTecnicoRegistro').value,
                logoEmpresa: currentCompLogoBase64
            });
            companyForm.style.display = 'none';
            renderCompaniesList();
            populateCompanySelects();
            renderDashboard();
            showToast(`Empresa "${saved.nomeCurto}" salva com sucesso!`, 'success');
        });
    }

    // Inicialização da Aplicação
    setupTabs();
    setupImageUploadHandlers();

    // Inicializa o armazenamento IndexedDB e atualiza a interface
    if (typeof ProjectStorage.init === 'function') {
        ProjectStorage.init().then(() => {
            populateCompanySelects();
            renderDashboard();
            if (activeProjectId) {
                const proj = ProjectStorage.getById(activeProjectId);
                if (proj) updateImageUploadPreviews(proj.data);
            }
        });
    }

    // Inicia no Dashboard de Projetos
    switchView('dashboard');
});
