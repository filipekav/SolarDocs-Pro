/**
 * Gerador de Formulários de Acesso e Orçamento de Conexão ENEL
 * 
 * - Modelo 1 (<= 10kW): Solicitação de Acesso para Microgeração com Potência Igual ou Inferior a 10kW (Anexo 3.A Módulo 3 - REN 956/2021 REV05)
 * - Modelo 2 (> 10kW): Formulário de Solicitação de Acesso para Microgeração Distribuída com Potência Superior a 10kW
 * 
 * O controle do modelo considera prioritariamente a Potência Nominal total dos inversores (Potência x Quantidade).
 */

function getCheckboxHtml(checked, label) {
    const mark = checked ? '✓' : '';
    return `<span class="chk-box-wrap"><span class="chk-box">${mark}</span><span class="chk-lbl">${label}</span></span>`;
}

/**
 * Calcula a Potência Nominal total dos inversores em kW
 */
function calcularPotenciaNominalInversor(d) {
    let rawPotInvStr = String(d.inversorPotencia || '').trim();
    if (rawPotInvStr.includes(',') && rawPotInvStr.includes('.')) {
        rawPotInvStr = rawPotInvStr.replace(/\./g, '').replace(',', '.');
    } else if (rawPotInvStr.includes(',')) {
        rawPotInvStr = rawPotInvStr.replace(',', '.');
    }
    const potInvVal = parseFloat(rawPotInvStr) || 0;
    const qtdInv = Math.max(1, parseInt(d.inversorQtd, 10) || 1);

    let potUnitKw = 0;
    let totalKw = 0;
    if (potInvVal > 0) {
        // Se maior que 100, valor está em Watts (ex: 6000W -> 6kW, 15000W -> 15kW); se <= 100, já está em kW (ex: 6kW, 15kW)
        potUnitKw = potInvVal > 100 ? (potInvVal / 1000) : potInvVal;
        totalKw = potUnitKw * qtdInv;
    } else if (d.potenciaSistema) {
        let rawPotSis = String(d.potenciaSistema).replace(',', '.');
        totalKw = parseFloat(rawPotSis) || 0;
        potUnitKw = totalKw / qtdInv;
    }

    const totalKwStr = Number.isInteger(totalKw) ? String(totalKw) : String(parseFloat(totalKw.toFixed(3)));
    return {
        potInvVal,
        qtdInv,
        potUnitKw,
        totalKw,
        totalKwStr
    };
}

/**
 * Determina se o projeto se enquadra no formulário de potência superior a 10kW
 */
function isFormularioSuperior10kW(d, calcPot) {
    if (d && d.modeloFormulario === 'superior_10kw') return true;
    if (d && d.modeloFormulario === 'ate_10kw') return false;
    const calc = calcPot || calcularPotenciaNominalInversor(d || {});
    return (calc.totalKw > 10);
}

/**
 * Formata telefone separando DDD e número
 */
function formatPhoneParts(phoneStr) {
    if (!phoneStr) return { ddd: '', num: '' };
    const raw = String(phoneStr).trim();
    const digits = raw.replace(/\D/g, '');
    if (digits.length >= 10) {
        const ddd = digits.slice(0, 2);
        const rest = digits.slice(2);
        let numFormatted = rest;
        if (rest.length === 9) {
            numFormatted = `${rest[0]} ${rest.slice(1, 5)}-${rest.slice(5)}`;
        } else if (rest.length === 8) {
            numFormatted = `${rest.slice(0, 4)}-${rest.slice(4)}`;
        }
        return { ddd, num: numFormatted };
    }
    return { ddd: '', num: raw };
}

/**
 * Formata data em slots separados para formulário
 */
function formatDateSlots(dateStr) {
    if (!dateStr) return '_______&nbsp;/&nbsp;_______&nbsp;/&nbsp;_______';
    const parts = String(dateStr).split('-');
    if (parts.length === 3) {
        const ano = parts[0];
        const mes = parts[1];
        const dia = parts[2];
        return `${dia}&nbsp;&nbsp;/&nbsp;&nbsp;${mes}&nbsp;&nbsp;/&nbsp;&nbsp;${ano}`;
    }
    return (typeof formatDateBR === 'function') ? formatDateBR(dateStr) : dateStr;
}

/**
 * MODELO 1: Potência IGUAL OU INFERIOR A 10kW (Anexo 3.A Módulo 3 - REN 956/2021 REV05)
 */
function gerarFormularioAcessoAte10kW(d, calcPot) {
    const dataFormatada = (typeof formatDateBR === 'function') ? formatDateBR(d.dataProjeto) : (d.dataProjeto || '');

    const isMono = (d.tipoConexao || 'MONOFÁSICA').toUpperCase().includes('MONO');
    const isBi = (d.tipoConexao || '').toUpperCase().includes('BI');
    const isTri = (d.tipoConexao || '').toUpperCase().includes('TRI');

    const isAereo = (d.tipoRamal || 'Aéreo').toLowerCase().includes('aéreo') || (d.tipoRamal || '').toLowerCase().includes('aereo');
    const isSubterraneo = (d.tipoRamal || '').toLowerCase().includes('subterrâneo') || (d.tipoRamal || '').toLowerCase().includes('subterraneo');

    const isGrupoB = (d.grupo || 'B').toUpperCase() === 'B';
    const isGrupoA = (d.grupo || '').toUpperCase() === 'A';

    const isSolar = (d.tipoFonte || 'Solar Fotovoltaica').toLowerCase().includes('solar');
    const isEolica = (d.tipoFonte || '').toLowerCase().includes('eólica') || (d.tipoFonte || '').toLowerCase().includes('eolica');
    const isHidraulica = (d.tipoFonte || '').toLowerCase().includes('hidraúlica') || (d.tipoFonte || '').toLowerCase().includes('hidraulica');
    const isBiomassa = (d.tipoFonte || '').toLowerCase().includes('biomassa');
    const isCogeracao = (d.tipoFonte || '').toLowerCase().includes('cogeração') || (d.tipoFonte || '').toLowerCase().includes('cogeracao');

    const classeFormatada = (d.classe || (d.modalidade ? d.modalidade.split(' ')[0] : 'B1')).trim().toUpperCase();

    const cepIsUfAte10 = d.cep && d.cep.trim().length <= 2;
    const cepFormatado = cepIsUfAte10 ? '' : (d.cep || '');

    const potenciaGeracaoKw = calcPot ? calcPot.totalKwStr : (d.potenciaSistema || '');
    const logoSrc = (typeof ASSETS !== 'undefined' && ASSETS.ENEL_PNG) ? ASSETS.ENEL_PNG : 'enel.png';

    return `
        <div class="doc-page form-ugd-page">
            <!-- CABEÇALHO DO FORMULÁRIO ENEL (ATÉ 10kW) -->
            <div class="enel-form-header">
                <div class="enel-logo-container">
                    <img src="${logoSrc}" alt="Enel" class="enel-logo-img">
                </div>
                <div class="enel-title-container">
                    <div class="enel-title-main">FORMULÁRIO DE ORÇAMENTO DE CONEXÃO</div>
                    <div class="enel-title-sub">SOLICITAÇÃO DE ACESSO PARA MICROGERAÇÃO DISTRIBUÍDA COM POTÊNCIA IGUAL OU INFERIOR A 10kW</div>
                    <div class="enel-title-norma">
                        <span>ANEXO 3.A MÓDULO 3 - REN 956/2021</span>
                        <span class="enel-rev">REV05</span>
                    </div>
                </div>
            </div>

            <!-- SEÇÃO 1 -->
            <div class="enel-section-banner">
                <span class="sec-title">1 - Identificação da Unidade Consumidora - UC</span>
                <span class="sec-req">(Preenchimento Obrigatório)</span>
            </div>
            <table class="enel-table">
                <tr>
                    <td style="width: 45%;">
                        <strong>Código da UC:</strong> ${d.uc || ''}
                    </td>
                    <td>
                        ${getCheckboxHtml(isGrupoB, 'Grupo B')}
                        &nbsp;&nbsp;
                        ${getCheckboxHtml(isGrupoA, 'Grupo A')}
                        &nbsp;&nbsp;
                        <strong>Classe:</strong> ${classeFormatada}
                    </td>
                </tr>
                <tr>
                    <td colspan="2">
                        <strong>Titular da UC :</strong> ${d.clienteNome || ''}
                    </td>
                </tr>
                <tr>
                    <td colspan="2">
                        <div class="row-flex">
                            <span style="flex:2.2;"><strong>Rua/Av.:</strong> ${d.endereco || ''}</span>
                            <span style="flex:0.9;"><strong>Nº:</strong> ${d.numero || '0000'}</span>
                            <span style="flex:1.1;"><strong>CEP:</strong> ${cepFormatado}</span>
                        </div>
                    </td>
                </tr>
                <tr>
                    <td colspan="2">
                        <div class="row-flex">
                            <span style="flex:1;"><strong>Bairro:</strong> ${d.bairro || ''}</span>
                            <span style="flex:1;"><strong>Cidade:</strong> ${d.cidade || ''}</span>
                        </div>
                    </td>
                </tr>
                <tr>
                    <td colspan="2">
                        <strong>E-mail:</strong> ${d.clienteEmail || ''}
                    </td>
                </tr>
                <tr>
                    <td colspan="2">
                        <div class="row-flex">
                            <span style="flex:1;"><strong>Telefone:</strong> ${d.clienteTelefone ? d.clienteTelefone : '( )'}</span>
                            <span style="flex:1;"><strong>Celular:</strong> ${d.clienteTelefone ? d.clienteTelefone : '( )'}</span>
                        </div>
                    </td>
                </tr>
                <tr>
                    <td colspan="2">
                        <strong>CNPJ/CPF:</strong> ${d.clienteCpf || ''}
                    </td>
                </tr>
            </table>

            <!-- SEÇÃO 2 -->
            <div class="enel-section-banner">
                <span class="sec-title">2 - Dados da Unidade Consumidora</span>
                <span class="sec-req">(Preenchimento Obrigatório)</span>
            </div>
            <table class="enel-table">
                <tr>
                    <td style="width: 50%;">
                        <strong>Localização em coordenadas (em graus decimais):</strong>
                    </td>
                    <td>
                        <strong>Latitude: </strong> ${d.latitude || ''}° &nbsp;&nbsp;
                        <strong>Longitude: </strong> ${d.longitude || ''}°
                    </td>
                </tr>
                <tr>
                    <td>
                        <strong>Potência instalada (kW):</strong> ${d.potenciaSistema || potenciaGeracaoKw}
                    </td>
                    <td>
                        <strong>Tensão de atendimento (V):</strong> ${d.tensaoAtendimento || '220'}
                    </td>
                </tr>
                <tr>
                    <td colspan="2">
                        <strong>Tipo de conexão:</strong>
                        &nbsp;&nbsp;&nbsp;&nbsp;
                        ${getCheckboxHtml(isMono, 'Monofásica')}
                        &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
                        ${getCheckboxHtml(isBi, 'Bifásica')}
                        &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
                        ${getCheckboxHtml(isTri, 'Trifásica')}
                    </td>
                </tr>
                <tr>
                    <td colspan="2">
                        <strong>Tipo de ramal:</strong>
                        &nbsp;&nbsp;&nbsp;&nbsp;
                        ${getCheckboxHtml(isAereo, 'Aéreo')}
                        &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
                        ${getCheckboxHtml(isSubterraneo, 'Subterrâneo')}
                    </td>
                </tr>
            </table>

            <!-- SEÇÃO 3 -->
            <div class="enel-section-banner">
                <span class="sec-title">3 - Dados da Geração</span>
                <span class="sec-req">(Preenchimento Obrigatório)</span>
            </div>
            <table class="enel-table">
                <tr>
                    <td colspan="2">
                        <strong>Potência instalada de geração (kW):</strong> ${potenciaGeracaoKw}
                    </td>
                </tr>
                <tr>
                    <td colspan="2">
                        <strong>Tipo da Fonte de Geração:</strong><br>
                        <div style="margin-top: 4px; display: flex; gap: 14px; flex-wrap: wrap;">
                            ${getCheckboxHtml(isHidraulica, 'Hidráulica')}
                            ${getCheckboxHtml(isCogeracao, 'Cogeração Qualificada')}
                            ${getCheckboxHtml(isEolica, 'Eólica')}
                            ${getCheckboxHtml(isBiomassa, 'Biomassa')}
                            ${getCheckboxHtml(isSolar, 'Solar')}
                        </div>
                    </td>
                </tr>
                <tr>
                    <td colspan="2">
                        <strong>Outra (especificar):</strong> ____________________________________________________________________
                    </td>
                </tr>
            </table>

            <!-- SEÇÃO 4 -->
            <div class="enel-section-banner">
                <span class="sec-title">4 - Documentação a Ser Anexada</span>
                <span class="sec-req">(Anexo Obrigatório)</span>
            </div>
            <div class="enel-docs-box">
                <ol class="enel-docs-list">
                    <li>1. Documento de responsabilidade técnica (projeto e execução) do conselho profissional competente, que identifique o número do registro válido e o nome do responsável técnico, o local da obra ou serviço e as atividades profissionais desenvolvidas, caso seja exigível na legislação específica e na forma prevista nessa legislação.</li>
                    <li>2. Diagrama unifilar contemplando Geração/Proteção (inversor, se for o caso)/Medição e memorial descritivo da instalação.</li>
                    <li>3. Certificado de conformidade do(s) inversor(es) ou número de registro da concessão do Inmetro do(s) inversor(es) para a tensão nominal de conexão com a rede.</li>
                    <li>4. Dados necessários para registro da central geradora conforme disponível no site da ANEEL, a depender do tipo de fonte.</li>
                    <li>5. Lista de unidades consumidoras participantes do sistema de compensação (se houver) indicando a porcentagem de rateio dos créditos e o enquadramento, conforme Resolução Normativa nº 482/2012.</li>
                    <li>6. Cópia de instrumento jurídico que comprove o compromisso de solidariedade entre os integrantes, se houver.</li>
                    <li>7. Documento que comprove o reconhecimento pela ANEEL da cogeração qualificada, se houver.</li>
                    <li>8. No caso de ligação de nova unidade consumidora ou aumento de carga de unidade existente, devem ser apresentadas as informações descritas nas Regras de Prestação do Serviço Público de Distribuição de Energia Elétrica para os respectivos casos.</li>
                </ol>
            </div>

            <!-- SEÇÃO 5 -->
            <div class="enel-section-banner">
                <span class="sec-title">5 - Contato na Distribuidora (preenchido pela Distribuidora)</span>
                <span class="sec-req">(Informação à ser repassada pela Distribuidora)</span>
            </div>
            <table class="enel-table">
                <tr><td><strong>Responsável/Área:</strong></td></tr>
                <tr><td><strong>Endereço:</strong></td></tr>
                <tr><td><strong>Telefone:</strong></td></tr>
                <tr><td><strong>E-mail:</strong></td></tr>
            </table>

            <!-- SEÇÃO 6 -->
            <div class="enel-section-banner">
                <span class="sec-title">6 - Solicitante</span>
                <span class="sec-req">(Preenchimento Obrigatório)</span>
            </div>
            <table class="enel-table">
                <tr><td colspan="2"><strong>Nome/Procurador Legal:</strong> ${d.clienteNome || ''}</td></tr>
                <tr><td colspan="2"><strong>Telefone:</strong> ${d.clienteTelefone || ''}</td></tr>
                <tr><td colspan="2"><strong>E-mail:</strong> ${d.clienteEmail || ''}</td></tr>
            </table>

            <!-- ASSINATURA -->
            <div class="enel-signature-block">
                <div class="sig-col-left">
                    <span class="sig-date-text">${d.cidadeDoc || 'Pacajus - CE'}, ${dataFormatada}</span>
                    <div class="sig-line"></div>
                    <span class="sig-label">Local / Data</span>
                </div>
                <div class="sig-col-right">
                    <div class="sig-line" style="margin-top: 15px;"></div>
                    <span class="sig-label">Assinatura do Representante Legal</span>
                </div>
            </div>
        </div>
    `;
}

/**
 * MODELO 2: Potência SUPERIOR A 10kW
 * Adaptado fielmente ao modelo aprovado (Microgeração Distribuída > 10kW - 1 página A4, 6 seções)
 */
function gerarFormularioAcessoSuperior10kW(d, calcPot) {
    const isMono = (d.tipoConexao || 'MONOFÁSICA').toUpperCase().includes('MONO');
    const isBi = (d.tipoConexao || '').toUpperCase().includes('BI');
    const isTri = (d.tipoConexao || '').toUpperCase().includes('TRI');

    const isAereo = (d.tipoRamal || 'Aéreo').toLowerCase().includes('aéreo') || (d.tipoRamal || '').toLowerCase().includes('aereo');
    const isSubterraneo = (d.tipoRamal || '').toLowerCase().includes('subterrâneo') || (d.tipoRamal || '').toLowerCase().includes('subterraneo');

    const isSolar = (d.tipoFonte || 'Solar Fotovoltaica').toLowerCase().includes('solar');
    const isEolica = (d.tipoFonte || '').toLowerCase().includes('eólica') || (d.tipoFonte || '').toLowerCase().includes('eolica');
    const isHidraulica = (d.tipoFonte || '').toLowerCase().includes('hidraúlica') || (d.tipoFonte || '').toLowerCase().includes('hidraulica');
    const isBiomassa = (d.tipoFonte || '').toLowerCase().includes('biomassa');
    const isCogeracao = (d.tipoFonte || '').toLowerCase().includes('cogeração') || (d.tipoFonte || '').toLowerCase().includes('cogeracao');

    const potenciaGeracaoKwStr = calcPot ? calcPot.totalKwStr : (d.potenciaSistema || '');
    const potenciaInstaladaFormatada = d.potenciaSistema || potenciaGeracaoKwStr;
    const tensaoAtendimentoFormatada = d.tensaoAtendimento || '380';
    const classeFormatada = (d.classe || (d.modalidade ? d.modalidade.split(' ')[0] : 'B1')).trim().toUpperCase();

    const cepIsUf = d.cep && d.cep.trim().length <= 2;
    const cepFormatado = cepIsUf ? '' : (d.cep || '');

    const phone = formatPhoneParts(d.clienteTelefone);
    const celPhone = formatPhoneParts(d.clienteCelular);

    const dataFormatada = (typeof formatDateBR === 'function') ? formatDateBR(d.dataProjeto) : (d.dataProjeto || '');
    const localNome = d.cidade || (d.cidadeDoc ? d.cidadeDoc.split('-')[0].trim() : 'Horizonte');

    // Quadradinho de marcação fiel ao modelo aprovado (preto quando marcado, azul-acinzentado quando desmarcado)
    const sqBox = (checked) => `<span style="display:inline-block;width:11px;height:11px;vertical-align:middle;border:1px solid ${checked ? '#000' : '#4f6d9e'};background:${checked ? '#000' : '#5b76a8'};margin-left:4px;-webkit-print-color-adjust:exact;print-color-adjust:exact;"></span>`;

    return `
        <div class="doc-page form-ugd-page" style="padding: 14mm 15mm; font-family: 'Calibri', Arial, sans-serif; color: #000; font-size: 9pt;">
            <style>
                .aneel-sup10-table {
                    width: 100%;
                    border-collapse: collapse;
                    border: 1.5px solid #000;
                    table-layout: fixed;
                    font-size: 8.8pt;
                }
                .aneel-sup10-table td {
                    border: 1px solid #000;
                    padding: 4px 6px;
                    vertical-align: middle;
                    line-height: 1.25;
                }
                .aneel-sup10-sec {
                    background-color: #c4c4c4 !important;
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                    text-align: center;
                    font-weight: bold;
                    font-size: 9pt;
                    padding: 4px 6px !important;
                    border-top: 1.5px solid #000 !important;
                    border-bottom: 1.5px solid #000 !important;
                }
                .aneel-sup10-table td:first-child {
                    border-left: 1.5px solid #000 !important;
                }
                .aneel-sup10-table td:last-child {
                    border-right: 1.5px solid #000 !important;
                }
                .aneel-sup10-grid-soft td {
                    border-top: 1px solid #d9d9d9;
                    border-bottom: 1px solid #d9d9d9;
                }
                .aneel-sup10-doc-row td {
                    border-top: 1px solid #d9d9d9;
                    border-bottom: 1px solid #d9d9d9;
                    border-left: none;
                    border-right: none;
                    padding: 4px 6px;
                    font-size: 8.5pt;
                }
            </style>

            <table class="aneel-sup10-table">
                <colgroup>
                    <col style="width: 10%;">
                    <col style="width: 15%;">
                    <col style="width: 15%;">
                    <col style="width: 10%;">
                    <col style="width: 15%;">
                    <col style="width: 15%;">
                    <col style="width: 12%;">
                    <col style="width: 8%;">
                </colgroup>

                <!-- SEÇÃO 1 -->
                <tr>
                    <td colspan="8" class="aneel-sup10-sec">1 - Identificação da Unidade Consumidora - UC</td>
                </tr>
                <tr>
                    <td colspan="4">Código da UC:${d.uc || ''}</td>
                    <td colspan="4">Classe: ${classeFormatada}</td>
                </tr>
                <tr>
                    <td colspan="8">Titular da UC:${d.clienteNome || ''}</td>
                </tr>
                <tr>
                    <td colspan="4">Rua/Av.:${d.endereco || ''}</td>
                    <td colspan="1">Nº:${d.numero || ''}</td>
                    <td colspan="3">CEP:${cepFormatado}</td>
                </tr>
                <tr>
                    <td colspan="4">Bairro:${d.bairro || ''}</td>
                    <td colspan="4">Cidade:${d.cidade || ''}</td>
                </tr>
                <tr>
                    <td colspan="8">E-mail:${d.clienteEmail || ''}</td>
                </tr>
                <tr>
                    <td colspan="4">Telefone: ( ${phone.ddd ? phone.ddd : '&nbsp;&nbsp;&nbsp;&nbsp;'} ) ${phone.num || ''}</td>
                    <td colspan="4">Celular: ( ${celPhone.ddd ? celPhone.ddd : '&nbsp;&nbsp;&nbsp;&nbsp;'} ) ${celPhone.num || ''}</td>
                </tr>
                <tr>
                    <td colspan="8">CNPJ/CPF:${d.clienteCpf || ''}</td>
                </tr>

                <!-- SEÇÃO 2 -->
                <tr>
                    <td colspan="8" class="aneel-sup10-sec">2 - Dados da Unidade Consumidora</td>
                </tr>
                <tr>
                    <td colspan="4">Potência instalada (kW): ${potenciaInstaladaFormatada ? potenciaInstaladaFormatada + 'kw' : ''}</td>
                    <td colspan="4">Tensão de atendimento (V): ${tensaoAtendimentoFormatada ? tensaoAtendimentoFormatada + 'v' : ''}</td>
                </tr>
                <tr>
                    <td colspan="2">Tipo de conexão:</td>
                    <td colspan="2" style="text-align:center;">monofásica ${sqBox(isMono)}</td>
                    <td colspan="2" style="text-align:center;">bifásica ${sqBox(isBi)}</td>
                    <td colspan="2" style="text-align:center;">trifásica ${sqBox(isTri)}</td>
                </tr>
                <tr>
                    <td colspan="2">Tipo de ramal:</td>
                    <td colspan="2" style="text-align:center;">aéreo ${sqBox(isAereo)}</td>
                    <td colspan="4" style="padding-left: 16px;">subterrâneo ${sqBox(isSubterraneo)}</td>
                </tr>

                <!-- SEÇÃO 3 -->
                <tr>
                    <td colspan="8" class="aneel-sup10-sec">3 - Dados da Geração</td>
                </tr>
                <tr>
                    <td colspan="8" style="border-bottom: 1px solid #d9d9d9;">Potência instalada de geração (kW): ${potenciaGeracaoKwStr ? potenciaGeracaoKwStr + 'kw' : ''}</td>
                </tr>
                <tr>
                    <td colspan="8" style="border-top: none; border-bottom: 1px solid #d9d9d9;">Tipo da Fonte de Geração:</td>
                </tr>
                <tr>
                    <td colspan="8" style="border-top: none; border-bottom: 1px solid #d9d9d9; padding: 6px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; width:100%;">
                            <span>Hidráulica ${sqBox(isHidraulica)}</span>
                            <span>Solar ${sqBox(isSolar)}</span>
                            <span>Eólica ${sqBox(isEolica)}</span>
                            <span>Biomassa ${sqBox(isBiomassa)}</span>
                            <span>Cogeração Qualificada ${sqBox(isCogeracao)}</span>
                        </div>
                    </td>
                </tr>
                <tr>
                    <td colspan="8" style="border-top: none;">Outra (especificar):</td>
                </tr>

                <!-- SEÇÃO 4 -->
                <tr>
                    <td colspan="8" class="aneel-sup10-sec">4 - Documentação a Ser Anexada</td>
                </tr>
                <tr class="aneel-sup10-doc-row">
                    <td style="text-align:right; width:8%; border-right: 1px solid #d9d9d9;">1.</td>
                    <td colspan="6">ART do Responsável Técnico pelo projeto elétrico e instalação do sistema de microgeração</td>
                    <td style="text-align:center;">${sqBox(true)}</td>
                </tr>
                <tr class="aneel-sup10-doc-row">
                    <td style="text-align:right; border-right: 1px solid #d9d9d9;">2.</td>
                    <td colspan="6">Projeto elétrico das instalações de conexão, memorial descritivo</td>
                    <td style="text-align:center;">${sqBox(true)}</td>
                </tr>
                <tr class="aneel-sup10-doc-row">
                    <td style="text-align:right; border-right: 1px solid #d9d9d9;">3.</td>
                    <td colspan="6">Diagrama unifilar e de blocos do sistema de geração, carga e proteção</td>
                    <td style="text-align:center;">${sqBox(true)}</td>
                </tr>
                <tr class="aneel-sup10-doc-row">
                    <td style="text-align:right; border-right: 1px solid #d9d9d9; vertical-align:top;">4.</td>
                    <td colspan="6">Certificado de conformidade do(s) inversor(es) ou número de registro da concessão do Inmetro do(s) inversor(es) para a tensão nominal de conexão com a rede.</td>
                    <td style="text-align:center;">${sqBox(true)}</td>
                </tr>
                <tr class="aneel-sup10-doc-row">
                    <td style="text-align:right; border-right: 1px solid #d9d9d9; vertical-align:top;">5.</td>
                    <td colspan="6">Dados necessários ao registro da central geradora conforme disponível no site da ANEEL:<br><span style="color:#0000ee; text-decoration:underline;">www.aneel.gov.br/scg</span></td>
                    <td style="text-align:center;">${sqBox(false)}</td>
                </tr>
                <tr class="aneel-sup10-doc-row">
                    <td style="text-align:right; border-right: 1px solid #d9d9d9; vertical-align:top;">6.</td>
                    <td colspan="6">Lista de unidades consumidoras participantes do sistema de compensação (se houver) indicando a porcentagem de rateio dos créditos e o enquadramento conforme incisos VI a VIII do art. 2º da Resolução Normativa nº 482/2012</td>
                    <td style="text-align:center;">${sqBox(false)}</td>
                </tr>
                <tr class="aneel-sup10-doc-row">
                    <td style="text-align:right; border-right: 1px solid #d9d9d9; vertical-align:top;">7.</td>
                    <td colspan="6">Cópia de instrumento jurídico que comprove o compromisso de solidariedade entre os integrantes (se houver)</td>
                    <td style="text-align:center;">${sqBox(false)}</td>
                </tr>
                <tr class="aneel-sup10-doc-row">
                    <td style="text-align:right; border-right: 1px solid #d9d9d9; vertical-align:top;">8.</td>
                    <td colspan="6">Documento que comprove o reconhecimento, pela ANEEL, da cogeração qualificada (se houver)</td>
                    <td style="text-align:center;">${sqBox(false)}</td>
                </tr>

                <!-- SEÇÃO 5 -->
                <tr>
                    <td colspan="8" class="aneel-sup10-sec">5 - Contato na Distribuidora (preenchido pela Distribuidora)</td>
                </tr>
                <tr class="aneel-sup10-grid-soft">
                    <td colspan="8" style="height: 20px;">Responsável/Área:</td>
                </tr>
                <tr class="aneel-sup10-grid-soft">
                    <td colspan="8" style="height: 20px;">Endereço:</td>
                </tr>
                <tr class="aneel-sup10-grid-soft">
                    <td colspan="8" style="height: 20px;">Telefone:</td>
                </tr>
                <tr class="aneel-sup10-grid-soft">
                    <td colspan="8" style="height: 20px;">E-mail:</td>
                </tr>

                <!-- SEÇÃO 6 -->
                <tr>
                    <td colspan="8" class="aneel-sup10-sec">6 - Solicitante</td>
                </tr>
                <tr class="aneel-sup10-grid-soft">
                    <td colspan="8" style="height: 20px;">Nome/Procurador Legal:</td>
                </tr>
                <tr class="aneel-sup10-grid-soft">
                    <td colspan="8" style="height: 20px;">Telefone:</td>
                </tr>
                <tr class="aneel-sup10-grid-soft">
                    <td colspan="8" style="height: 20px;">E-mail:</td>
                </tr>
                <tr class="aneel-sup10-grid-soft">
                    <td colspan="8" style="height: 28px;">&nbsp;</td>
                </tr>

                <!-- RODAPÉ: LOCAL, DATA E ASSINATURA -->
                <tr>
                    <td colspan="2" style="text-align:center; border-top: 1px solid #000; border-right: none; border-bottom: none; padding-top: 18px; vertical-align: bottom;">
                        <div style="border-bottom: 1px solid #000; width: 82%; margin: 0 auto; padding-bottom: 2px;">${localNome}</div>
                    </td>
                    <td colspan="2" style="text-align:center; border-top: 1px solid #000; border-left: none; border-right: none; border-bottom: none; padding-top: 18px; vertical-align: bottom;">
                        <div style="border-bottom: 1px solid #000; width: 78%; margin: 0 auto; padding-bottom: 2px;">${dataFormatada}</div>
                    </td>
                    <td colspan="4" style="text-align:center; border-top: 1px solid #000; border-left: none; border-bottom: none; padding-top: 18px; vertical-align: bottom;">
                        <div style="border-bottom: 1px solid #000; width: 88%; margin: 0 auto; padding-bottom: 2px;">&nbsp;</div>
                    </td>
                </tr>
                <tr>
                    <td colspan="2" style="text-align:center; border-top: none; border-right: none; padding-top: 3px; padding-bottom: 8px; font-size: 8.5pt;">
                        Local
                    </td>
                    <td colspan="2" style="text-align:center; border-top: none; border-left: none; border-right: none; padding-top: 3px; padding-bottom: 8px; font-size: 8.5pt;">
                        Data
                    </td>
                    <td colspan="4" style="text-align:center; border-top: none; border-left: none; padding-top: 3px; padding-bottom: 8px; font-size: 8.5pt;">
                        Assinatura do Responsável
                    </td>
                </tr>
            </table>
        </div>
    `;
}

/**
 * MODELO 3: Formulário de Solicitação de Acesso Simplificado (Portal Enel)
 * 1 página A4 — Identificação da UC, Dados da Geração, Dados da UC e Assinatura
 */
function gerarFormularioAcessoSimplificadoEnel(d, calcPot) {
    const potGeracaoKw = calcPot ? calcPot.totalKwStr : (d.potenciaSistema || '');
    const isSup10 = calcPot ? calcPot.totalKw > 10 : false;
    const tipoGeracao = isSup10 ? 'Microgeração > 10 kW' : 'Microgeração ≤ 10 kW';

    const fonteRaw = (d.tipoFonte || 'Solar Fotovoltaica').toLowerCase();
    const fonteCurta = fonteRaw.includes('solar') ? 'Solar' : (d.tipoFonte || 'Solar');

    const classeSubgrupo = (d.classe || (d.modalidade ? d.modalidade.split(' ')[0] : 'B1')).trim().toUpperCase();
    const classeDesc = d.subclasse || (classeSubgrupo === 'B2' ? 'Rural' : classeSubgrupo === 'B3' ? 'Comercial' : 'Residencial');

    const cepIsUf = d.cep && d.cep.trim().length <= 2;
    const cepFormatado = cepIsUf ? '' : (d.cep || '');

    const conexaoRaw = (d.tipoConexao || 'MONOFÁSICA').toLowerCase();
    const conexaoCap = conexaoRaw.charAt(0).toUpperCase() + conexaoRaw.slice(1);
    const tensao = d.tensaoAtendimento || (conexaoRaw.includes('tri') ? '220V/380V' : '220V');
    const tensaoFmt = String(tensao).toUpperCase().includes('V') ? tensao : (conexaoRaw.includes('tri') && String(tensao) === '380' ? '220V/380V' : `${tensao}V`);

    const dataFormatada = (typeof formatDateBR === 'function') ? formatDateBR(d.dataProjeto) : (d.dataProjeto || '');
    const localNome = (d.cidade || (d.cidadeDoc ? d.cidadeDoc.split('-')[0].trim() : 'PACAJUS')).toUpperCase();

    return `
        <div class="doc-page form-ugd-page" style="padding: 18mm 16mm; font-family: 'Times New Roman', Times, serif; color: #000; font-size: 11pt; line-height: 1.35;">
            <style>
                .enel-simp-title {
                    text-align: center;
                    font-weight: bold;
                    font-size: 12.5pt;
                    margin-bottom: 18px;
                    letter-spacing: 0.2px;
                }
                .enel-simp-sec {
                    font-weight: bold;
                    font-size: 10.8pt;
                    margin: 14px 0 4px 0;
                }
                .enel-simp-table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-bottom: 6px;
                    font-size: 10.5pt;
                }
                .enel-simp-table td {
                    border: 1px solid #000;
                    padding: 4px 7px;
                    vertical-align: middle;
                }
            </style>

            <div class="enel-simp-title">FORMULÁRIO DE SOLICITAÇÃO DE ACESSO PARA GERAÇÃO DISTRIBUÍDA</div>

            <div class="enel-simp-sec">IDENTIFICAÇÃO DA UNIDADE CONSUMIDORA</div>
            <table class="enel-simp-table">
                <tr>
                    <td style="width: 50%;"><strong>Código da UC:</strong> ${d.uc || ''}</td>
                    <td style="width: 50%;"><strong>Classe:</strong> ${classeDesc}</td>
                </tr>
                <tr>
                    <td colspan="2"><strong>Titular:</strong> ${d.clienteNome || ''}</td>
                </tr>
                <tr>
                    <td><strong>CEP:</strong> ${cepFormatado}</td>
                    <td><strong>Logradouro:</strong> ${d.endereco || ''}</td>
                </tr>
                <tr>
                    <td><strong>Número:</strong> ${d.numero || '0'}</td>
                    <td><strong>Complemento:</strong> ${d.complemento || ''}</td>
                </tr>
                <tr>
                    <td><strong>Bairro:</strong> ${d.bairro || ''}</td>
                    <td><strong>Cidade:</strong> ${d.cidade || ''}</td>
                </tr>
                <tr>
                    <td colspan="2"><strong>E-mail:</strong> ${d.clienteEmail || ''}</td>
                </tr>
                <tr>
                    <td><strong>Telefone 1:</strong> ${d.clienteTelefone || ''}</td>
                    <td><strong>Telefone 2:</strong> ${d.clienteCelular || ''}</td>
                </tr>
                <tr>
                    <td colspan="2"><strong>CPF/CNPJ:</strong> ${d.clienteCpf || ''}</td>
                </tr>
            </table>

            <div class="enel-simp-sec">DADOS DA GERAÇÃO</div>
            <table class="enel-simp-table">
                <tr>
                    <td style="width: 50%;"><strong>Potência instalada:</strong> ${potGeracaoKw}kW</td>
                    <td style="width: 50%;"><strong>Tipo da geração:</strong> ${tipoGeracao}</td>
                </tr>
                <tr>
                    <td><strong>Tipo de fonte de geração:</strong> ${fonteCurta}</td>
                    <td><strong>Quantidade UCs que recebem crédito:</strong> 0</td>
                </tr>
                <tr>
                    <td colspan="2"><strong>Data de implantação:</strong> ${dataFormatada}</td>
                </tr>
            </table>

            <div class="enel-simp-sec">DADOS DA UNIDADE CONSUMIDORA</div>
            <table class="enel-simp-table">
                <tr>
                    <td style="width: 50%;"><strong>Carga instalada:</strong> ${d.potenciaSistema || potGeracaoKw}kW</td>
                    <td style="width: 50%;"><strong>Tensão atendimento:</strong> ${tensaoFmt}</td>
                </tr>
                <tr>
                    <td><strong>Tipo conexão:</strong> ${conexaoCap}</td>
                    <td><strong>Tipo ramal:</strong> ${d.tipoRamal || 'Aéreo'}</td>
                </tr>
                <tr>
                    <td><strong>Corrente disjuntor:</strong> ${d.disjuntorEntrada || '32'}A</td>
                    <td><strong>Subgrupo:</strong> ${classeSubgrupo}</td>
                </tr>
                <tr>
                    <td colspan="2"><strong>Modalidade:</strong> Consumo Local</td>
                </tr>
                <tr>
                    <td><strong>Ordenada UTM (m):</strong> ${d.latitude || ''}</td>
                    <td><strong>Abscissa UTM (m):</strong> ${d.longitude || ''}</td>
                </tr>
            </table>

            <div style="margin-top: 22px; line-height: 2.1; font-size: 10.8pt;">
                <div><strong>Número da solicitação:</strong> ${d.solicitacaoNumero || ''}</div>
                <div><strong>Nome/Procurador legal:</strong> ${d.clienteNome || ''}</div>
                <div><strong>Telefone:</strong> ${d.clienteTelefone || ''}</div>
                <div><strong>E-mail:</strong> ${d.clienteEmail || ''}</div>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-top: 52px; text-align: center; font-size: 10.5pt;">
                <div style="width: 30%;">
                    <div style="border-bottom: 1px solid #000; padding-bottom: 2px;">${localNome}</div>
                    <div style="margin-top: 3px;">Local</div>
                </div>
                <div style="width: 22%;">
                    <div style="border-bottom: 1px solid #000; padding-bottom: 2px;">${dataFormatada}</div>
                    <div style="margin-top: 3px;">Data</div>
                </div>
                <div style="width: 42%;">
                    <div style="border-bottom: 1px solid #000; padding-bottom: 2px;">&nbsp;</div>
                    <div style="margin-top: 3px;">Assinatura</div>
                </div>
            </div>
        </div>
    `;
}

/**
 * Função principal geradora do Formulário de Acesso Enel
 * Seleciona automaticamente entre o modelo <= 10kW ou > 10kW baseado na Potência Nominal do Inversor
 */
function gerarFormularioAcesso(data) {
    const d = data || {};
    const calcPot = calcularPotenciaNominalInversor(d);
    const isSuperior = isFormularioSuperior10kW(d, calcPot);

    if (isSuperior) {
        return gerarFormularioAcessoSuperior10kW(d, calcPot);
    } else {
        return gerarFormularioAcessoAte10kW(d, calcPot);
    }
}
