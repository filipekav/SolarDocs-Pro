function formatDateExtenso(dateStr) {
    if (!dateStr) return '20 de julho de 2026';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
        const ano = parts[0];
        const mesIdx = parseInt(parts[1], 10) - 1;
        const dia = parseInt(parts[2], 10);
        const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
        return `${dia} de ${meses[mesIdx] || 'julho'} de ${ano}`;
    }
    return dateStr;
}

function getHeaderHtml(pageNum, d) {
    if (pageNum === 1) return '';
    const logoSrc = (d && d.logoEmpresa) ? d.logoEmpresa : ((typeof ASSETS !== 'undefined' && ASSETS.LOGO_JPEG) ? ASSETS.LOGO_JPEG : 'logo.jpeg');
    return `
        <div class="memorial-header">
            <img src="${logoSrc}" alt="Logo Empresa" class="memorial-header-logo">
        </div>
    `;
}

function getFooterHtml(pageNum) {
    return `
        <div class="memorial-footer">
            <span class="page-number">${pageNum}</span>
        </div>
    `;
}

/**
 * Renderiza uma imagem customizada ou um placeholder interativo para o Memorial Descritivo.
 * Se defaultSvg for fornecido e não houver imagem customizada, exibe o SVG padrão garantindo
 * renderização gráfica completa na tela e na impressão/PDF.
 */
function renderMemorialImage(fieldName, imgData, placeholderText, heightPx, icon = '📷', defaultSvg = null) {
    if (imgData && typeof imgData === 'string' && imgData.startsWith('data:image')) {
        return `
            <div class="memorial-img-wrapper has-image" data-field="${fieldName}">
                <div class="img-preview-frame" style="max-height: ${heightPx}px;">
                    <img src="${imgData}" alt="${placeholderText}" class="memorial-custom-img" style="max-height: ${heightPx}px;">
                    <div class="img-hover-overlay">
                        <span class="overlay-text">🔄 Clique para alterar ou remover</span>
                    </div>
                </div>
            </div>
        `;
    }

    if (defaultSvg) {
        return `
            <div class="memorial-img-wrapper has-default-svg" data-field="${fieldName}" title="Clique ou arraste uma foto para substituir">
                <div class="img-preview-frame" style="min-height: ${heightPx}px; display: flex; align-items: center; justify-content: center; position: relative;">
                    ${defaultSvg}
                    <div class="img-hover-overlay">
                        <span class="overlay-text">📁 Clique ou arraste uma foto para substituir</span>
                    </div>
                </div>
            </div>
        `;
    }

    return `
        <div class="memorial-img-wrapper is-empty" data-field="${fieldName}" title="Clique ou arraste uma imagem para cá">
            <div class="img-placeholder interactive-dropzone" style="height: ${heightPx}px;">
                <div class="placeholder-content">
                    <span class="placeholder-icon">${icon}</span>
                    <span class="placeholder-text">[ ${placeholderText} ]</span>
                    <span class="placeholder-hint">📁 Clique para carregar ou arraste uma foto</span>
                </div>
            </div>
        </div>
    `;
}

function gerarGraficoGeracaoSVG(data) {
    const geracao = getGeracaoMensal(data);
    // Dados mensais Fev a Dez + Média
    const mesesGrafico = [
        { label: 'Fev', val: Number(data.gerFev) || 720 },
        { label: 'Mar', val: Number(data.gerMar) || 780 },
        { label: 'Abr', val: Number(data.gerAbr) || 760 },
        { label: 'Mai', val: Number(data.gerMai) || 740 },
        { label: 'Jun', val: Number(data.gerJun) || 700 },
        { label: 'Jul', val: Number(data.gerJul) || 720 },
        { label: 'Ago', val: Number(data.gerAgo) || 760 },
        { label: 'Set', val: Number(data.gerSet) || 800 },
        { label: 'Out', val: Number(data.gerOut) || 820 },
        { label: 'Nov', val: Number(data.gerNov) || 790 },
        { label: 'Dez', val: Number(data.gerDez) || 770 }
    ];

    const soma = mesesGrafico.reduce((acc, m) => acc + m.val, 0);
    const media = Math.round(soma / mesesGrafico.length);
    mesesGrafico.push({ label: 'Media', val: media });

    const maxVal = Math.max(...mesesGrafico.map(m => m.val), 900);

    const svgW = 650;
    const svgH = 200;
    const paddingL = 65;
    const paddingR = 20;
    const paddingT = 30;
    const paddingB = 45;
    const chartW = svgW - paddingL - paddingR;
    const chartH = svgH - paddingT - paddingB;

    const barW = 28;
    const gap = (chartW - (barW * mesesGrafico.length)) / (mesesGrafico.length + 1);

    let barsSVG = '';

    // Linhas de grade Y (0, 200, 400, 600, 800)
    const gridLines = [0, 200, 400, 600, 800];
    gridLines.forEach(gVal => {
        const yPos = (svgH - paddingB) - (gVal / maxVal) * chartH;
        barsSVG += `
            <line x1="${paddingL}" y1="${yPos}" x2="${svgW - paddingR}" y2="${yPos}" stroke="#e0e0e0" stroke-width="1"/>
            <text x="${paddingL - 8}" y="${yPos + 3}" text-anchor="end" font-size="8" font-family="Arial" fill="#666">${gVal},00 kWh</text>
        `;
    });

    mesesGrafico.forEach((item, idx) => {
        const xPos = paddingL + gap + idx * (barW + gap);
        const barH = (item.val / maxVal) * chartH;
        const yPos = (svgH - paddingB) - barH;

        const isMedia = item.label === 'Media';
        const color = isMedia ? '#1976d2' : '#0d47a1';

        barsSVG += `
            <rect x="${xPos}" y="${yPos}" width="${barW}" height="${barH}" fill="${color}" rx="1.5"/>
            <text x="${xPos + barW / 2}" y="${yPos - 5}" text-anchor="middle" font-size="7" font-family="Arial" font-weight="bold" fill="#333">${item.val.toFixed(2).replace('.', ',')} kWh</text>
            <text x="${xPos + barW / 2}" y="${svgH - paddingB + 14}" text-anchor="middle" font-size="8.5" font-family="Arial" fill="#333">${item.label}</text>
        `;
    });

    return `
        <svg viewBox="0 0 ${svgW} ${svgH}" width="${svgW}" height="${svgH}" xmlns="http://www.w3.org/2000/svg" style="background:#fff; margin: 4px auto; max-width: 100%; height: auto; display: block;">
            <text x="${paddingL}" y="16" font-size="11" font-family="Arial" font-weight="bold" fill="#666">Previsão de Geração de Energia Mensal</text>
            ${barsSVG}
            <!-- Legenda da Média -->
            <rect x="${svgW / 2 - 50}" y="${svgH - 16}" width="12" height="8" fill="#1976d2" rx="1"/>
            <text x="${svgW / 2 - 32}" y="${svgH - 9}" font-size="8.5" font-family="Arial" fill="#333">${media.toFixed(2).replace('.', ',')} kWh (Média)</text>
        </svg>
    `;
}

function gerarPlacaSinalizacaoSVG() {
    return `
        <div style="text-align: center; margin: 8px 0;">
            <svg viewBox="0 0 350 200" width="280" height="160" xmlns="http://www.w3.org/2000/svg" style="display:inline-block; vertical-align:middle; background:#fff;">
                <!-- Dimensões 25cm x 18cm -->
                <line x1="25" y1="12" x2="295" y2="12" stroke="#333" stroke-width="1" stroke-dasharray="3,3"/>
                <polygon points="25,12 31,9 31,15" fill="#333"/>
                <polygon points="295,12 289,9 289,15" fill="#333"/>
                <text x="160" y="10" text-anchor="middle" font-size="9" font-family="Arial" fill="#333">25 cm</text>

                <line x1="310" y1="25" x2="310" y2="185" stroke="#333" stroke-width="1" stroke-dasharray="3,3"/>
                <polygon points="310,25 307,31 313,31" fill="#333"/>
                <polygon points="310,185 307,179 313,179" fill="#333"/>
                <text x="318" y="110" text-anchor="start" font-size="9" font-family="Arial" fill="#333">18 cm</text>

                <!-- Placa Amarela -->
                <rect x="25" y="25" width="270" height="160" fill="#ffeb3b" stroke="#000" stroke-width="2.5" rx="12"/>
                <rect x="35" y="35" width="250" height="42" fill="#000" rx="3"/>
                <text x="160" y="66" text-anchor="middle" font-size="20" font-family="Arial" font-weight="900" fill="#ffeb3b" letter-spacing="2">CUIDADO</text>
                
                <text x="160" y="104" text-anchor="middle" font-size="13" font-family="Arial" font-weight="bold" fill="#000" letter-spacing="1">RISCO DE CHOQUE</text>
                <text x="160" y="124" text-anchor="middle" font-size="13" font-family="Arial" font-weight="bold" fill="#000" letter-spacing="1">ELÉTRICO</text>
                <text x="160" y="156" text-anchor="middle" font-size="14" font-family="Arial" font-weight="bold" fill="#000" letter-spacing="1">GERAÇÃO PRÓPRIA</text>
            </svg>
        </div>
    `;
}

function gerarPadraoMedicaoSVG() {
    return `
        <div style="text-align: center; margin: 6px 0;">
            <svg viewBox="0 0 540 280" width="460" height="235" xmlns="http://www.w3.org/2000/svg" style="display:inline-block; vertical-align:middle; background:#fff; border: 1px solid #ccc; border-radius: 4px;">
                <!-- Título do Desenho -->
                <text x="270" y="20" text-anchor="middle" font-size="11" font-family="Arial" font-weight="bold" fill="#000">DESENHO 03 - PADRÃO DE MEDIÇÃO EM BAIXA TENSÃO (ENEL CE)</text>
                
                <!-- Solo / Piso Acabado -->
                <line x1="30" y1="230" x2="510" y2="230" stroke="#795548" stroke-width="2.5"/>
                <line x1="30" y1="234" x2="510" y2="234" stroke="#8d6e63" stroke-width="1" stroke-dasharray="4,3"/>
                <text x="495" y="225" text-anchor="end" font-size="8" font-family="Arial" fill="#555">Piso Acabado / Calçada</text>

                <!-- Poste / Mureta -->
                <rect x="80" y="35" width="24" height="195" fill="#e0e0e0" stroke="#424242" stroke-width="1.5"/>
                <text x="70" y="130" text-anchor="middle" font-size="8" font-family="Arial" fill="#424242" transform="rotate(-90 70 130)">Poste / Mureta</text>

                <!-- Cabeçote / Pingadeira no Topo -->
                <path d="M 92 35 L 92 28 Q 92 24 100 24 L 108 24 L 108 30 L 102 30 Q 98 30 98 35 Z" fill="#757575" stroke="#333" stroke-width="1"/>
                <path d="M 120 22 Q 110 26 104 26" fill="none" stroke="#d32f2f" stroke-width="1.8"/> <!-- Ramal Fase -->
                <path d="M 120 26 Q 110 30 104 30" fill="none" stroke="#1976d2" stroke-width="1.8"/> <!-- Ramal Neutro -->
                <text x="125" y="24" font-size="7.5" font-family="Arial" fill="#d32f2f" font-weight="bold">Ramal de Entrada Enel</text>

                <!-- Eletroduto de Entrada Descendo -->
                <line x1="98" y1="35" x2="98" y2="95" stroke="#616161" stroke-width="3"/>
                <path d="M 98 95 L 98 105 L 140 105" fill="none" stroke="#616161" stroke-width="3"/>

                <!-- Caixa de Medição (Visor para rua) -->
                <rect x="140" y="80" width="85" height="100" fill="#f5f5f5" stroke="#1565c0" stroke-width="2" rx="3"/>
                <rect x="150" y="90" width="65" height="42" fill="#e3f2fd" stroke="#1976d2" stroke-width="1.2" rx="2"/>
                <!-- Visor / Medidor -->
                <circle cx="182" cy="111" r="14" fill="#ffffff" stroke="#333" stroke-width="1"/>
                <text x="182" y="114" text-anchor="middle" font-size="7" font-family="Arial" font-weight="bold" fill="#000">kWh</text>
                <text x="182" y="128" text-anchor="middle" font-size="6" font-family="Arial" fill="#1565c0">Medidor Bidirecional</text>
                
                <!-- Disjuntor da Medição -->
                <rect x="167" y="142" width="30" height="24" fill="#fff" stroke="#333" stroke-width="1.2"/>
                <text x="182" y="157" text-anchor="middle" font-size="7" font-family="Arial" font-weight="bold" fill="#000">Disjuntor</text>
                <text x="140" y="74" font-size="8" font-family="Arial" font-weight="bold" fill="#1565c0">Caixa de Medição (Policarbonato)</text>

                <!-- Placa de Sinalização Instalada no Padrão -->
                <rect x="235" y="100" width="70" height="45" fill="#ffeb3b" stroke="#000" stroke-width="1.5" rx="3"/>
                <rect x="238" y="103" width="64" height="12" fill="#000" rx="1"/>
                <text x="270" y="112" text-anchor="middle" font-size="6.5" font-family="Arial" font-weight="bold" fill="#ffeb3b">CUIDADO</text>
                <text x="270" y="125" text-anchor="middle" font-size="5" font-family="Arial" font-weight="bold" fill="#000">GERAÇÃO PRÓPRIA</text>
                <text x="270" y="135" text-anchor="middle" font-size="4.5" font-family="Arial" fill="#000">RISCO DE CHOQUE</text>
                <!-- Linha apontando a placa instalada ao lado da caixa -->
                <line x1="225" y1="122" x2="235" y2="122" stroke="#f57f17" stroke-width="1.2" stroke-dasharray="2,2"/>
                <text x="235" y="93" font-size="7.5" font-family="Arial" font-weight="bold" fill="#d50000">Placa de Advertência</text>
                <text x="235" y="157" font-size="6.5" font-family="Arial" fill="#555">(Fixada ao lado do visor)</text>

                <!-- Saída para Carga / QGBT -->
                <path d="M 182 180 L 182 205 L 340 205" fill="none" stroke="#616161" stroke-width="3"/>
                <text x="345" y="208" font-size="7.5" font-family="Arial" font-weight="bold" fill="#333">Saída para QGBT / Cargas →</text>

                <!-- Aterramento descendo -->
                <path d="M 197 180 L 197 220 L 220 220 L 220 248" fill="none" stroke="#2e7d32" stroke-width="2"/>
                <!-- Caixa de Inspeção de Aterramento no Solo -->
                <rect x="205" y="230" width="30" height="24" fill="#cfd8dc" stroke="#37474f" stroke-width="1.2"/>
                <circle cx="220" cy="242" r="5" fill="#fff" stroke="#2e7d32" stroke-width="1.2"/>
                <line x1="220" y1="242" x2="220" y2="275" stroke="#bf360c" stroke-width="3"/> <!-- Haste de Aterramento -->
                <text x="242" y="244" font-size="7" font-family="Arial" font-weight="bold" fill="#2e7d32">Caixa de Inspeção</text>
                <text x="228" y="268" font-size="6.5" font-family="Arial" fill="#bf360c">Haste Cobreada 2,40m</text>

                <!-- Cotas Técnicas -->
                <line x1="125" y1="130" x2="125" y2="230" stroke="#757575" stroke-width="1"/>
                <line x1="120" y1="130" x2="130" y2="130" stroke="#757575" stroke-width="1"/>
                <line x1="120" y1="230" x2="130" y2="230" stroke="#757575" stroke-width="1"/>
                <text x="118" y="180" text-anchor="end" font-size="7.5" font-family="Arial" fill="#555">1,60 m</text>

                <!-- Notas Normativas Enel -->
                <rect x="340" y="45" width="185" height="120" fill="#fafafa" stroke="#bbb" stroke-width="0.8" rx="2"/>
                <text x="350" y="62" font-size="8" font-family="Arial" font-weight="bold" fill="#000">NOTAS TÉCNICAS (ENEL CE):</text>
                <text x="350" y="78" font-size="7" font-family="Arial" fill="#333">1. Conforme CNC-OMBR-MAT-18-0122-EDBR.</text>
                <text x="350" y="93" font-size="7" font-family="Arial" fill="#333">2. Caixa em policarbonato com visor voltado</text>
                <text x="350" y="105" font-size="7" font-family="Arial" fill="#333">&nbsp;&nbsp;&nbsp;&nbsp;para a via pública (acesso livre).</text>
                <text x="350" y="120" font-size="7" font-family="Arial" fill="#333">3. Placa de advertência de geração própria</text>
                <text x="350" y="132" font-size="7" font-family="Arial" fill="#333">&nbsp;&nbsp;&nbsp;&nbsp;indispensável e indelével.</text>
                <text x="350" y="147" font-size="7" font-family="Arial" fill="#333">4. Aterramento exclusivo conforme NBR 5410.</text>
            </svg>
        </div>
    `;
}

function gerarMemorialDescritivo(data) {
    const d = data || {};
    const dataExtenso = formatDateExtenso(d.dataProjeto);
    const clienteNome = (d.clienteNome || '').toUpperCase();
    const capaLogoSrc = d.logoEmpresa || ((typeof ASSETS !== 'undefined' && ASSETS.LOGO_JPEG) ? ASSETS.LOGO_JPEG : 'logo.jpeg');

    // Cálculos de Potência dos Módulos
    const potenciaModWp = Number(d.moduloPotencia) || 0;
    const qtdModulos = Number(d.moduloQtd) || 0;
    const potenciaTotalModulosKwp = ((potenciaModWp * qtdModulos) / 1000).toFixed(3).replace('.', ',');

    let rawPotInvStr = String(d.inversorPotencia || '').trim();
    if (rawPotInvStr.includes(',') && rawPotInvStr.includes('.')) {
        rawPotInvStr = rawPotInvStr.replace(/\./g, '').replace(',', '.');
    } else if (rawPotInvStr.includes(',')) {
        rawPotInvStr = rawPotInvStr.replace(',', '.');
    }
    const potenciaInvRaw = parseFloat(rawPotInvStr) || 0;
    const potenciaInvKw = potenciaInvRaw > 100 ? (potenciaInvRaw / 1000) : potenciaInvRaw;
    const potenciaInvKwStr = potenciaInvKw > 0 
        ? (Number.isInteger(potenciaInvKw) ? String(potenciaInvKw) : String(parseFloat(potenciaInvKw.toFixed(3))).replace('.', ','))
        : '';

    let rawPotMaxCcStr = String(d.inversorPotMaxCc || '').trim();
    if (rawPotMaxCcStr.includes(',') && rawPotMaxCcStr.includes('.')) {
        rawPotMaxCcStr = rawPotMaxCcStr.replace(/\./g, '').replace(',', '.');
    } else if (rawPotMaxCcStr.includes(',')) {
        rawPotMaxCcStr = rawPotMaxCcStr.replace(',', '.');
    }
    const potMaxCcRaw = parseFloat(rawPotMaxCcStr) || 0;
    const potMaxCcKw = potMaxCcRaw > 100 ? (potMaxCcRaw / 1000) : potMaxCcRaw;
    const potMaxCcKwStr = potMaxCcKw > 0
        ? (Number.isInteger(potMaxCcKw) ? String(potMaxCcKw) : String(parseFloat(potMaxCcKw.toFixed(3))).replace('.', ','))
        : (d.inversorPotMaxCc || '');

    const qtdInversores = Math.max(1, Number(d.inversorQtd) || 1);
    const potTotalInversoresVal = potenciaInvKw * qtdInversores;
    const potenciaInversorTotalKw = potTotalInversoresVal > 0
        ? (Number.isInteger(potTotalInversoresVal) ? String(potTotalInversoresVal) : String(parseFloat(potTotalInversoresVal.toFixed(3))).replace('.', ','))
        : '';
    const potenciaSistema = (d.potenciaSistema && String(d.potenciaSistema).trim()) ? String(d.potenciaSistema).trim() : potenciaInversorTotalKw;

    const geracao = getGeracaoMensal(d);
    const totalAnual = geracao.reduce((s, m) => s + (Number(m.valor) || 0), 0);

    const modulosPorString = Number(d.modulosPorString) || 9;
    const vocModulo = Number(d.moduloVoc) || 48.10;
    const vocTotalString = (vocModulo * modulosPorString).toFixed(2).replace('.', ',');

    // Loop de strings e capacidade de condução de corrente para a Tabela 6
    const numStrings = Math.max(1, parseInt(d.stringsQtd, 10) || (qtdInversores * Math.max(1, parseInt(d.stringsPorInversor, 10) || 1)));
    const capCondCC = (typeof getCapacidadeConducaoNBR5410 === 'function') ? getCapacidadeConducaoNBR5410(d.caboCCPos || '4,0') : '32,0';
    const capCondCA = (typeof getCapacidadeConducaoNBR5410 === 'function') ? getCapacidadeConducaoNBR5410(d.caboCAFase || '4.0') : '32,0';
    const tensaoCircuitoCA = (d.inversorVSaida || d.tensaoGeracao || d.tensaoAtendimento || '220').toString().replace(/V$/i, '').trim();

    // Determina a polaridade dos disjuntores da proteção CA conforme o tipo de saída do inversor / rede
    let polaridadeDisjuntor = 'monopolar';
    const tipoSaidaNorm = (d.inversorTipoSaida || d.tipoConexao || 'monofasica').toLowerCase();
    if (tipoSaidaNorm.includes('tri')) {
        polaridadeDisjuntor = 'tripolar';
    } else if (tipoSaidaNorm.includes('bi')) {
        polaridadeDisjuntor = 'bipolar';
    } else {
        polaridadeDisjuntor = 'monopolar';
    }

    let rowsProtecaoCA = '';
    for (let i = 1; i <= qtdInversores; i++) {
        const labelInv = qtdInversores > 1 ? `#Inversor ${i}` : '#Inversor 1';
        const dpsPadrao = polaridadeDisjuntor === 'tripolar'
            ? '04 DPS Classe II, tensão nominal de 275 VCA e corrente de descarga nominal/máxima de 20/40 kA por polo (3F+1N).'
            : (polaridadeDisjuntor === 'bipolar'
                ? '03 DPS Classe II, tensão nominal de 275 VCA e corrente de descarga nominal/máxima de 20/40 kA por polo (2F+1N).'
                : '02 DPS Classe II, tensão nominal de 275 VCA e corrente de descarga nominal/máxima de 20/40 kA por polo (1F+1N).');
        rowsProtecaoCA += `
            <tr>
                <td><strong>${labelInv}</strong></td>
                <td>01 disjuntor ${polaridadeDisjuntor} de ${d.disjuntorCA || '32'} A e curva característica tipo ${(d.curvaDisjuntorCA || 'C').toUpperCase()}.</td>
                <td>${d.dpsCA || dpsPadrao}</td>
            </tr>
        `;
    }

    let rowsStringsCC = '';
    for (let s = 1; s <= numStrings; s++) {
        rowsStringsCC += `
            <tr>
                <td>STRING ${s}</td>
                <td>CC 1,8 kV</td>
                <td>${d.moduloIsc || '17,50'}</td>
                <td>${vocTotalString}</td>
                <td>Cu-Sn, HEPR+XLPE, UV, 120º, 0,6/1,8 kVCC</td>
                <td>${d.caboCCPos || '4,0'}</td>
                <td>${capCondCC}</td>
                <td>${d.comprCC || '25,0'}</td>
                <td>${d.quedaCC || '0,76'}</td>
            </tr>
        `;
    }

    return `
        <div class="memorial-document">
            <!-- PÁGINA 1: CAPA -->
            <div class="doc-page memorial-page">
                ${getHeaderHtml(1, d)}
                <div class="capa-content">
                    <div class="capa-logo-container memorial-img-wrapper" data-field="logoEmpresa" title="Clique ou arraste para alterar o logo da empresa">
                        <img src="${capaLogoSrc}" alt="${d.empresaNome || 'Nova Energy'}" class="capa-logo">
                        <div class="capa-empresa-sub">${d.empresaNome || 'Nova Energy LTDA'}</div>
                    </div>

                    <div class="capa-titulo">
                        MEMORIAL DESCRITIVO DO SISTEMA DE MICROGERAÇÃO SOLAR FOTOVOLTAICA, ${clienteNome || '____________________'}, DE ${potenciaInversorTotalKw || '___'} kW DE POTÊNCIA INSTALADA CONECTADA A REDE DE BAIXA TENSÃO(BT)
                    </div>

                    <div class="capa-rodape">
                        ${d.cidadeDoc || 'Pacajus – CE'}, ${dataExtenso}
                    </div>
                </div>
                ${getFooterHtml(1)}
            </div>

            <!-- PÁGINA 2: SUMÁRIO -->
            <div class="doc-page memorial-page">
                ${getHeaderHtml(2, d)}
                <div class="memorial-body">
                    <h1 class="sumario-title">SUMÁRIO</h1>
                    
                    <div class="sumario-list">
                        <div class="sumario-item main"><span>1. OBJETIVOS:</span><span class="dots"></span><span class="num">3</span></div>
                        <div class="sumario-item main"><span>2. DESCRIÇÃO GERAL DO CONSUMIDOR:</span><span class="dots"></span><span class="num">3</span></div>
                        <div class="sumario-item main"><span>3. DESCRIÇÃO GERAL DA GERAÇÃO DISTRIBUÍDA:</span><span class="dots"></span><span class="num">5</span></div>
                        <div class="sumario-item sub"><span>3.1. Módulos fotovoltaicos:</span><span class="dots"></span><span class="num">5</span></div>
                        <div class="sumario-item sub"><span>3.2. Inversor:</span><span class="dots"></span><span class="num">6</span></div>
                        <div class="sumario-item sub"><span>3.3. Gráfico da previsão de rendimento mensal do sistema solar:</span><span class="dots"></span><span class="num">7</span></div>
                        <div class="sumario-item sub"><span>3.4. Estrutura de fixação dos módulos fotovoltaicos:</span><span class="dots"></span><span class="num">7</span></div>
                        <div class="sumario-item sub"><span>3.5. Dispositivos de proteção:</span><span class="dots"></span><span class="num">7</span></div>
                        <div class="sumario-item sub"><span>3.6. Aterramento:</span><span class="dots"></span><span class="num">8</span></div>
                        <div class="sumario-item sub"><span>3.7. Condutores:</span><span class="dots"></span><span class="num">9</span></div>
                        <div class="sumario-item sub"><span>3.8. Sinalização:</span><span class="dots"></span><span class="num">10</span></div>
                        <div class="sumario-item main"><span>4. ANEXOS:</span><span class="dots"></span><span class="num">11</span></div>
                        <div class="sumario-item sub"><span>4.1. Art – anotação de responsabilidade técnica;</span><span class="dots"></span><span class="num">13</span></div>
                        <div class="sumario-item sub"><span>4.2. Formulário de solicitação de acesso;</span><span class="dots"></span><span class="num">13</span></div>
                        <div class="sumario-item sub"><span>4.3. Diagrama unifilar básico;</span><span class="dots"></span><span class="num">13</span></div>
                        <div class="sumario-item sub"><span>4.4. Formulário de rateio;</span><span class="dots"></span><span class="num">13</span></div>
                        <div class="sumario-item sub"><span>4.5. Documentos do cliente;</span><span class="dots"></span><span class="num">13</span></div>
                        <div class="sumario-item sub"><span>4.6. Certificado de conformidade do inversor;</span><span class="dots"></span><span class="num">13</span></div>
                        <div class="sumario-item sub"><span>4.7. Datasheet dos módulos fotovoltaicos;</span><span class="dots"></span><span class="num">13</span></div>
                        <div class="sumario-item sub"><span>4.8. Datasheet do(s) inversor(es)</span><span class="dots"></span><span class="num">13</span></div>
                    </div>
                </div>
                ${getFooterHtml(2)}
            </div>

            <!-- PÁGINA 3: SEÇÕES 1 E 2 + FIGURA 01 -->
            <div class="doc-page memorial-page">
                ${getHeaderHtml(3, d)}
                <div class="memorial-body">
                    <h2>1. OBJETIVOS:</h2>
                    <p>Revisão da instalação de uma usina solar fotovoltaica conectada à <u>rede ${(d.tipoConexao || 'monofasica').toLowerCase()}</u> de BT da ENEL – CE de <u>${potenciaInversorTotalKw || '___'} kW</u> de potência instalada. Projeto revisado pelo tecnico <u>${d.tecnicoNome || '___'}</u>, com Registro Nacional: (CFT/CRT): <u>${d.tecnicoCpf || '___'}</u>, Número do TRT:<u>${d.tecnicoRegistro || '___'}</u> , para a empresa <u>${d.empresaNome || 'Nova Energy Ltda'}</u>, CNPJ:<u>${d.empresaCnpj || '___'}</u> situada na <u>${d.empresaEndereco || '___'}</u>.</p>

                    <h2>2. DESCRIÇÃO GERAL DO CONSUMIDOR:</h2>
                    <p>A tabela 01 possuem os dados do cliente onde será instalada a usina solar fotovoltaica.</p>

                    <div class="table-title">DADOS DO CLIENTE</div>
                    <table class="memorial-table">
                        <tr><td style="width:30%">NOME:</td><td><strong>${clienteNome || ''}</strong></td></tr>
                        <tr><td>CPF/CNPJ:</td><td>${d.clienteCpf || ''}</td></tr>
                        <tr><td>Nº DO CLIENTE:</td><td>${d.uc || ''}</td></tr>
                        <tr><td>MODALIDADE TARIFÁRIA</td><td>${d.modalidade || (d.classe ? `${d.classe} ${d.subclasse || ''}`.trim() : '')}</td></tr>
                        <tr><td>ENDEREÇO:</td><td>${d.endereco || ''}, n° ${d.numero || '0000'}, ${d.bairro || ''}, ${d.cidade || ''}-CE, CEP: ${d.cep || ''}</td></tr>
                        <tr><td>LATITUDE (Graus Decimais):</td><td>${d.latitude || ''}°</td></tr>
                        <tr><td>LONGITUDE (Graus Decimais):</td><td>${d.longitude || ''}°</td></tr>
                    </table>
                    <div class="table-caption">Tabela 01 – Dados gerais do cliente e do local de instalação da usina</div>

                    <p>A figura 01, ilustra a localização do empreendimento, em destaque, em relação a sua vizinhança:</p>

                    ${renderMemorialImage('imgCroquiLocalizacao', d.imgCroquiLocalizacao, 'Figura 01: Imagem de Satélite / Croquis de Localização', 450, '🛰️')}
                    <div class="figure-caption">Figura 01 – Croquis de localização do empreendimento.</div>
                </div>
                ${getFooterHtml(3)}
            </div>

            <!-- PÁGINA 4: FIGURAS 02, 03 E 04 -->
            <div class="doc-page memorial-page">
                ${getHeaderHtml(4, d)}
                <div class="memorial-body">
                    <p>Já a figura 02, ilustra a planta de situação com o arruamento e a figura 03, ilustra em detalhes a localização das placas, localização do(s) inversor(es) e o ponto de entrega.</p>

                    ${(typeof gerarPlantaSituacaoEmbutidaSVG === 'function')
                        ? `<div style="border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px; background: #fff; text-align: center; margin: 6px 0;">
                               ${gerarPlantaSituacaoEmbutidaSVG(d, 0, 0, '100%', '235').replace('<svg ', '<svg style="max-height:235px; width:100%; display:block;" ')}
                           </div>`
                        : renderMemorialImage('imgPlantaSituacao', d.imgPlantaSituacao, 'Figura 02: Planta de Situação com Arruamento', 230, '🗺️')}
                    <div class="figure-caption">Figura 02 – Planta de situação do empreendimento.</div>

                    <div style="border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px; background: #fff; text-align: center; margin: 6px 0;">
                        ${gerarEsquemaModulosInversorEntregaSVG(d)}
                    </div>
                    <div class="figure-caption">Figura 03 – Detalhes da localização dos módulos, inversores e do ponto de entrega do empreendimento.</div>

                    <p>A figura 04 mostra o disjuntor do padrão de entrada, que no caso é um de <u>${d.disjuntorEntrada || '32'}A ${(d.tipoConexao || 'monofasico').toLowerCase()}</u>.</p>

                    ${renderMemorialImage('imgDisjuntorPadrao', d.imgDisjuntorPadrao, 'Figura 04: Fotos do Disjuntor do Padrão do Cliente', 230, '⚡')}
                    <div class="figure-caption">Figura 04 – Disjuntor do padrão do cliente.</div>
                </div>
                ${getFooterHtml(4)}
            </div>

            <!-- PÁGINA 5: AUTOCONSUMO REMOTO & NORMAS TÉCNICAS -->
            <div class="doc-page memorial-page">
                ${getHeaderHtml(5, d)}
                <div class="memorial-body">
                    <p>A divisão do excedente será descrito na tabela 2.</p>

                    <table class="memorial-table">
                        <thead>
                            <tr><th colspan="4" style="text-align:center">DADOS DO AUTOCONSUMO REMOTO</th></tr>
                            <tr>
                                <th style="width:55%">ENDEREÇO DA UNIDADE CONSUMIDORA REMOTA</th>
                                <th style="width:20%">Nº CLIENTE</th>
                                <th style="width:12%">%</th>
                                <th style="width:13%">SOMA TOTAL 100</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>&nbsp;</td>
                                <td>&nbsp;</td>
                                <td>&nbsp;</td>
                                <td>&nbsp;</td>
                            </tr>
                        </tbody>
                    </table>
                    <div class="table-caption">Tabela 2 – Divisão da energia excedente com as outras unidades consumidoras.</div>

                    <h2>3. DESCRIÇÃO GERAL DA GERAÇÃO DISTRIBUÍDA:</h2>
                    <p>A usina solar fotovoltaica será instalada na unidade consumidora seguindo as seguintes normas técnicas:</p>
                    <ul class="normas-list">
                        <li>− Norma Técnica CNC-OMBR-MAT-18-0122-EDBR – Conexão de micro e minigeração distribuída a sistema elétrico da Enel Distribuidora Ceará;</li>
                        <li>− Norma Técnica CNC-OMBR-MAT-18-0124-EDCE – Fornecimento de energia elétrica em tensão secundária de distribuição da Enel Distribuidora Ceará;</li>
                        <li>− Norma Técnica CNC-OMBR-MAT-18-0125-EDCE – Fornecimento de energia elétrica em tensão primária de distribuição da Enel Distribuidora Ceará;</li>
                        <li>− ABNT NBR 5410:2010 – Instalações elétricas de baixa tensão;</li>
                        <li>− ABNT NBR 16690:2019 – Instalações elétricas de arranjos fotovoltaicos – Requisitos de projeto;</li>
                        <li>− ABNT NBR 6123:2013 – Forças devidas ao vento em edificações;</li>
                        <li>− NR 35 – Trabalho em altura;</li>
                        <li>− ABNT NBR IEC 61439-1:2016 Versão corrigida 2017 – Conjuntos de manobra e comando de baixa tensão. Parte 1: Regras gerais;</li>
                        <li>− ABNT NBR IEC 61439-2:2016 – Conjuntos de manobra e comando de baixa tensão. Parte 2: Conjuntos de manobra e comando de potência;</li>
                        <li>− IEC/TS 62548:2013 – Photovoltaic (PV) arrays: Design requirements;</li>
                        <li>− ABNT NBR 16612:2020 – Cabos de potência para sistemas fotovoltaicos, não halogenados, isolados, com cobertura, para tensão até 1,8 kV C.C. entre condutores – Requisitos de desempenho.</li>
                    </ul>

                    <p>A usina instalada terá uma potência instalada de geração de <u>${potenciaInversorTotalKw || '___'} kW (composta por ${qtdModulos} módulos fotovoltaicos de ${potenciaModWp} Wp totalizando ${potenciaTotalModulosKwp} kWp e ${qtdInversores} inversor(es) de ${potenciaInvKwStr} kW), com os módulos fixados paralelamente ao telhado cerâmico</u>. Nos tópicos seguintes serão descritos os componentes que compõe a usina solar.</p>
                </div>
                ${getFooterHtml(5)}
            </div>

            <!-- PÁGINA 6: MÓDULOS FOTOVOLTAICOS & INVERSOR -->
            <div class="doc-page memorial-page">
                ${getHeaderHtml(6, d)}
                <div class="memorial-body">
                    <h3>3.1. Módulos fotovoltaicos:</h3>
                    <p>As principais características dos módulos fotovoltaicos adquiridos pelo cliente são descritas na tabela 3 e o datasheet do mesmo está anexado no tópico 4 (ANEXOS).</p>

                    <div class="table-title">Especificações</div>
                    <table class="memorial-table">
                        <tr><td style="width:60%">MARCA:</td><td><strong>${d.moduloMarca || ''}</strong></td></tr>
                        <tr><td>MODELO:</td><td><strong>${d.moduloModelo || ''}</strong></td></tr>
                        <tr><td>POTÊNCIA NOMINAL DO MÓDULO (Wp):</td><td><strong>${d.moduloPotencia || ''}W</strong></td></tr>
                        <tr><td>Nº TOTAL DE MÓDULOS:</td><td><strong>${d.moduloQtd || ''}</strong></td></tr>
                        <tr><td>POTÊNCIA TOTAL DOS MÓDULOS (kWp):</td><td><strong>${potenciaTotalModulosKwp}WP</strong></td></tr>
                        <tr><td>ISC - CORRENTE DE CURTO CIRCUITO (A):</td><td><strong>${d.moduloIsc || ''}</strong></td></tr>
                        <tr><td>IMPPT - CORRENTE NOMINAL (A):</td><td><strong>${d.moduloImp || ''}</strong></td></tr>
                        <tr><td>VOC - TENSÃO DE CIRCUITO ABERTO (V):</td><td><strong>${d.moduloVoc || ''}</strong></td></tr>
                        <tr><td>VMPPT - TENSÃO NOMINAL (V):</td><td><strong>${d.moduloVmp || ''}</strong></td></tr>
                        <tr><td>EFICIÊNCIA DO MÓDULO:</td><td><strong>${d.moduloEficiencia || ''}%</strong></td></tr>
                    </table>
                    <div class="table-caption">Tabela 3 – Principais características dos módulos fotovoltaicos (em STC).</div>

                    <h3>3.2. Inversor:</h3>
                    <p>As principais características do(s) inversor(es) adquirido(s) pelo cliente são descritas da tabela 4 e o datasheet do mesmo está anexado no tópico 4 (ANEXOS).</p>

                    <div class="table-title">Especificações</div>
                    <table class="memorial-table">
                        <tr><td style="width:60%">MARCA:</td><td><strong>${d.inversorMarca || ''}</strong></td></tr>
                        <tr><td>MODELO:</td><td><strong>${d.inversorModelo || ''}</strong></td></tr>
                        <tr><td>POTÊNCIA MÁXIMA DA ENTRADA CC (kW):</td><td><strong>${potMaxCcKwStr}</strong></td></tr>
                        <tr><td>POTÊNCIA NOMINAL DO INVERSOR (kW):</td><td><strong>${potenciaInvKwStr}</strong></td></tr>
                        <tr><td>Nº TOTAL DE INVERSORES:</td><td><strong>${d.inversorQtd || ''}</strong></td></tr>
                        <tr><td>POTÊNCIA TOTAL DOS INVERSORES (kW):</td><td><strong>${potenciaInversorTotalKw}</strong></td></tr>
                        <tr><td>CORRENTE CA DO INVERSOR (A):</td><td><strong>${d.inversorINominal || ''}</strong></td></tr>
                        <tr><td>TENSÃO CA DO INVERSOR (V):</td><td><strong>${d.inversorVSaida || ''}</strong></td></tr>
                        <tr><td>TIPO DE SAÍDA:</td><td><strong>${d.inversorTipoSaida || 'MONOFASICA'}</strong></td></tr>
                        <tr><td>EFICIENCIA DO INVERSOR:</td><td><strong>${d.inversorEficiencia || ''}%</strong></td></tr>
                    </table>
                    <div class="table-caption">Tabela 4 – Principais características do(s) inversor(es).</div>

                    <p>O(s) inversor(es) será(ão) instalado(s) em local apropriado e com proteções adequadas as intempéries e de acesso não autorizado.</p>
                </div>
                ${getFooterHtml(6)}
            </div>

            <!-- PÁGINA 7: GRÁFICO 1 & ESTRUTURA DE FIXAÇÃO -->
            <div class="doc-page memorial-page">
                ${getHeaderHtml(7, d)}
                <div class="memorial-body">
                    <h3>3.3. Gráfico da previsão de rendimento mensal do sistema solar:</h3>
                    <p>O gráfico 1 descreve a previsão da produção de energia mensal do sistema instalado no cliente.</p>

                    ${gerarGraficoGeracaoSVG(d)}
                    <div class="figure-caption">Gráfico 1 – Previsão de geração de energia mensal (kWh) para a usina do cliente.</div>

                    <h3>3.4. Estrutura de fixação dos módulos fotovoltaicos:</h3>
                    <p>A estrutura de fixação dos módulos fotovoltaicos na residência do cliente será composta por perfis e suportes em alumínio anodizado e periféricos em aço inox 304 para garantir maior resistência a corrosão, segurança e confiabilidade com uma vida útil em cerca de <u>12 anos</u>. A estrutura de fixação estará aterrada por condutor de proteção (PE) de 4,0 mm², em cor verde ou verde e amarelo, e conectados ao Barramento de Equipotencialização Principal (BEP), quando existente, ou será feito o aterramento conforme o que prescreve a NBR 5410 e a tabela 1 da CNC OMBR-MAT-18-0124-EDCE.</p>

                    <p>Em caso de instalação em uma altura maior que 2,0 m do solo, os montadores deverão seguir as normas de trabalho em altura descritos na NR35.</p>

                    <p>As bases de ancoragem dos trilhos que servirão de fixação dos módulos deverão estar igualmente espaçadas e com uma distância máxima de 3,0 m entre elas para adequar-se a norma ABNT NBR 6123:2013.</p>

                    <p>O local de instalação dos módulos deverá estar disposto sem, ou com o menor sombreamento possível, a fim de maximizar a eficiência do sistema.</p>
                </div>
                ${getFooterHtml(7)}
            </div>

            <!-- PÁGINA 8: DISPOSITIVOS DE PROTEÇÃO & ATERRAMENTO -->
            <div class="doc-page memorial-page">
                ${getHeaderHtml(8, d)}
                <div class="memorial-body">
                    <h3>3.5. Dispositivos de proteção:</h3>
                    <p>O conjunto de geração e conexão está dotado de proteção integrada contemplando:</p>
                    <ul class="dot-list">
                        <li>Elemento de interrupção;</li>
                        <li>Sub e sobretensão (inversor);</li>
                        <li>Sub e sobrefrequência (inversor);</li>
                        <li>Sincronismo (inversor);</li>
                        <li>Anti-ilhamento (inversor);</li>
                        <li>Curto-circuito (inversor);</li>
                        <li>Sobrecarga (inversor).</li>
                    </ul>

                    <p>O inversor será convenientemente configurado durante o processo de instalação, para atendimento aos parâmetros mínimos de segurança e confiabilidade definidos pela Enel/CE na sua CNC-OMBR-MAT-18-0122-EDBR. Os detalhes do sistema de proteção podem ser consultados no diagrama unifilar básico em anexo.</p>

                    <p>A proteção CA, localizada em caixa de montagem elétrica adequada (cf. ABNT NBR IEC 61439-1/-2:2016) e distinta daquela destinada à proteção CC (cf. item “4.2.5.7” da ABNT NBR 5410:2010), inclui os seguintes dispositivos descritos na tabela 5, com o intuito de proteger os cabos contra correntes maiores que o permitido por norma.</p>

                    <div class="table-title">DISPOSITIVOS DE PROTEÇÃO CA</div>
                    <table class="memorial-table">
                        <thead>
                            <tr>
                                <th style="width:20%">SÉRIE</th>
                                <th style="width:40%">DISJUNTOR</th>
                                <th style="width:40%">DPS CA</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${rowsProtecaoCA}
                        </tbody>
                    </table>
                    <div class="table-caption">Tabela 5 – Descrição dos dispositivos de proteção CA.</div>

                    <p>Todas as proteções estão detalhadas também no Diagrama Unifilar anexado no tópico 4 (ANEXOS). O ponto de conexão do sistema fotovoltaico será feito no quadro de distribuição <u>interno, sendo este</u> localizado dentro da edificação, não havendo modificação do ponto de conexão (padrão de entrada) da unidade consumidora. O fornecimento e medição de energia são feitos através de padrão de entrada ${(d.tipoConexao || 'monofásica').toLowerCase()}, em ${d.tensaoAtendimento || '220'} V.</p>

                    <h3>3.6. Aterramento:</h3>
                    <p>O aterramento de módulos, estruturas metálicas, inversores, quadros CC e CA será feito com condutores de cobre com um diâmetro mínimo de 4mm e interligado ao sistema de aterramento da residência, promovendo a equipotencialização global da instalação. Caso a residência não possua aterramento adequado, o mesmo será feito</p>
                </div>
                ${getFooterHtml(8)}
            </div>

            <!-- PÁGINA 9: FÓRMULAS E EQUAÇÕES DE CONDUTORES -->
            <div class="doc-page memorial-page">
                ${getHeaderHtml(9, d)}
                <div class="memorial-body">
                    <p>com hastes de aço cobreado de 15 mm de diâmetro e comprimento mínimo de 2000 mm, de acordo com a tabela 4 da CNC-OMBR-MAT-18-0124-EDCE.</p>

                    <h3>3.7. Condutores:</h3>
                    <p>Para dimensionamento dos condutores, levou-se em consideração as normas brasileiras para instalação de sistemas elétricos de baixa tensão (NBR 5410); a temperatura ambiente de 30ºC; a temperatura do condutor em regime permanente de 70 ºC; instalado em eletroduto aparente de seção circular sobre a parede; com os condutores encostados um ao outro na vertical; a inclusão de fator de segurança de 5% no comprimento de cada condutor; e a avaliação geral da queda de tensão sempre pelo pior cenário e com um limite de queda de tensão de 3% entre os módulos e o inversor e entre o inversor e o ponto de conexão.</p>

                    <p>Para o dimensionamento da secção dos cabos CC é usado a equação abaixo:</p>

                    <div class="formula-box">
                        <div class="formula-eq">
                            S<sub>cc</sub> = <span class="fraction"><span class="numerator">2 · ρ · d · I</span><span class="denominator">ΔV</span></span>
                        </div>
                    </div>
                    <div class="formula-where">
                        onde:<br>
                        − Scc − secção dos cabos CC (mm²);<br>
                        ρ − resistividade do condutor (cobre = 0,0173 Ω · mm²/m);<br>
                        − d − distância simples percorrida pelo condutor (m);<br>
                        − I − corrente (A);<br>
                        ΔV − queda de tensão (V).
                    </div>

                    <p>A queda de tensão em condutor CC máxima permitida, de acordo com a norma IEC/TS 62548:2013, é de 3%.</p>

                    <p>Para o dimensionamento da secção dos cabos CA é usado a equação abaixo:</p>

                    <div class="formula-box">
                        <div class="formula-eq">
                            ΔV (%) = <span class="fraction"><span class="numerator">2 · ρ · d · I</span><span class="denominator">S<sub>CA</sub> · V<sub>t</sub></span></span> · 100
                        </div>
                    </div>
                    <div class="formula-where">
                        onde:<br>
                        − ΔV − queda de tensão (%);<br>
                        SCA − secção dos cabos CA (mm²);<br>
                        − ρ − resistividade do condutor (cobre = 0,0173 Ω · mm²/m);<br>
                        − d − distância simples percorrida pelo condutor (m);<br>
                        − I − corrente (A);<br>
                        − Vt − tensão de CA do inversor (V).
                    </div>

                    <p>No caso de um inversor trifásico, a queda de tensão percentual será:</p>

                    <div class="formula-box">
                        <div class="formula-eq">
                            ΔV (%) = <span class="fraction"><span class="numerator">√3 · 2 · ρ · d · I</span><span class="denominator">S<sub>CA</sub> · V</span></span> · 100
                        </div>
                    </div>

                    <p>Já no caso do dimensionamento da secção dos cabos CA, a queda de tensão máxima permitida, de acordo com a norma ABNT NBR 5410:2013 é de 2%.</p>
                </div>
                ${getFooterHtml(9)}
            </div>

            <!-- PÁGINA 10: TABELA 6 & SINALIZAÇÃO -->
            <div class="doc-page memorial-page">
                ${getHeaderHtml(10, d)}
                <div class="memorial-body">
                    <p>A tabela 6 descreve as características dos condutores utilizados na instalação da usina, os quais foram selecionados de acordo com a tabela C-3 da ABNT NBR 16612:2020 e a tabela 33 da ABNT NBR 5410:2013.</p>

                    <table class="memorial-table small-text">
                        <thead>
                            <tr>
                                <th>CIRCUITO</th>
                                <th>TIPO</th>
                                <th>I<sub>b</sub> (A)</th>
                                <th>Tensão (V)</th>
                                <th>TIPO DE CONDUTOR</th>
                                <th>DIÂMETRO CONDUTOR (mm²)</th>
                                <th>CAP. DE COND. CORRENTE (A)</th>
                                <th>COMPR. (m)</th>
                                <th>ΔV (%)</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${rowsStringsCC}
                            <tr>
                                <td>FASE - QCA</td>
                                <td>CA ${tensaoCircuitoCA} V</td>
                                <td>${d.inversorINominal || '25'}</td>
                                <td>${tensaoCircuitoCA}</td>
                                <td>Cabo Cu, PVC, 70º, 750V</td>
                                <td>${d.caboCAFase || '4.0'}</td>
                                <td>${capCondCA}</td>
                                <td>${d.comprCA || '19,0'}</td>
                                <td>${d.quedaCA || '1,12'}</td>
                            </tr>
                            <tr>
                                <td>QCA-QGBT</td>
                                <td>CA ${tensaoCircuitoCA} V</td>
                                <td>${d.inversorINominal || '25'}</td>
                                <td>${tensaoCircuitoCA}</td>
                                <td>Cabo Cu, PVC, 70º, 750V</td>
                                <td>${d.caboCAFase || '4.0'}</td>
                                <td>${capCondCA}</td>
                                <td>7,0</td>
                                <td>${d.quedaCA || '1,12'}</td>
                            </tr>
                        </tbody>
                    </table>
                    <div class="table-caption">Tabela 6 – Descrição dos condutores da usina solar.</div>

                    <h3>3.8. Sinalização:</h3>
                    <p>Seguindo a CNC-OMBR-MAT-18-0122-EDBR, no padrão de entrada do consumidor será instalada uma placa de sinalização de geração própria, conforme especificação técnica da distribuidora. A placa deve possuir as seguintes características:</p>
                    <ul class="normas-list">
                        <li>− Espessura: 2 mm;</li>
                        <li>− Material: chapa galvalume (43,5% zinco, 55% alumínio e 1,5% silício) nº 22 USG (0,79 mm), cantos arredondados;</li>
                        <li>− Cor de fundo: amarela, em epóxi;</li>
                        <li>− Letras: cor preta, tinta eletrostática em pó;</li>
                        <li>− Na chapa deverá ser aplicada uma demão de fundo anti-corrosivo de espessura mínima de 30 μm (frente e fundo).</li>
                    </ul>
                </div>
                ${getFooterHtml(10)}
            </div>

            <!-- PÁGINA 11: ANEXOS -->
            <div class="doc-page memorial-page">
                ${getHeaderHtml(11, d)}
                <div class="memorial-body">
                    <h2>4. ANEXOS:</h2>
                    <ul class="anexos-list">
                        <li><strong>4.1.</strong> TRT – anotação de responsabilidade técnica;</li>
                        <li><strong>4.2.</strong> Formulário de solicitação de acesso;</li>
                        <li><strong>4.3.</strong> Diagrama unifilar básico;</li>
                        <li><strong>4.4.</strong> Formulário de rateio;</li>
                        <li><strong>4.5.</strong> Documentos do cliente;</li>
                        <li><strong>4.6.</strong> Certificado de conformidade do inversor;</li>
                        <li><strong>4.7.</strong> Datasheet dos módulos fotovoltaicos;</li>
                        <li><strong>4.8.</strong> Datasheet do(s) inversor(es)</li>
                    </ul>
                </div>
                ${getFooterHtml(11)}
            </div>
        </div>
    `;
}

/**
 * Gera automaticamente o esquema vetorial da Figura 03 do Memorial:
 * Arranjo dos Módulos (Strings) -> Inversor(es) -> QSS -> QGBT -> Ponto de Entrega (Medição Enel)
 */
function gerarEsquemaModulosInversorEntregaSVG(d) {
    const invQtd = Math.max(1, parseInt(d.inversorQtd, 10) || 1);
    const stringsQtd = Math.max(1, parseInt(d.stringsQtd, 10) || (invQtd * (parseInt(d.stringsPorInversor, 10) || 1)) || 2);
    const modPorString = Math.max(1, parseInt(d.modulosPorString, 10) || 8);
    const modQtd = parseInt(d.moduloQtd, 10) || (stringsQtd * modPorString);
    const modPot = d.moduloPotencia || '600';
    const modMarca = d.moduloMarca || 'TSUN';
    const invMarca = d.inversorMarca || 'SAJ';
    const invModelo = d.inversorModelo || '';
    const calcPot = (typeof calcularPotenciaNominalInversor === 'function')
        ? calcularPotenciaNominalInversor(d)
        : { totalKwStr: String(((parseFloat(d.inversorPotencia || 6000) * invQtd) / 1000)).replace('.', ',') };

    const caboCC = d.caboCCPos || '4,0';
    const caboCA = d.caboCAFase || '6,0';
    const disjCA = d.disjuntorCA || '32';
    const curvaCA = d.curvaDisjuntorCA || 'C';
    const disjEntrada = d.disjuntorEntrada || '63';
    const tensao = d.tensaoAtendimento || '220';
    const conexao = (d.tipoConexao || 'MONOFÁSICA').toUpperCase();

    // Desenha até 6 strings visualmente (se houver mais, mostra 5 + resumo "... +N strings")
    const maxDrawStrings = Math.min(stringsQtd, 6);
    const hasOverflow = stringsQtd > 6;
    const drawCount = hasOverflow ? 5 : maxDrawStrings;

    const areaTop = 26;
    const areaHeight = 162;
    const rowStep = areaHeight / Math.max(drawCount + (hasOverflow ? 1 : 0), 1);
    const modBoxH = Math.min(20, rowStep - 8);
    const visibleMods = Math.min(modPorString, 10);
    const modBoxW = Math.min(16, 175 / visibleMods - 2);

    let stringsSvg = '';
    const busX = 248;
    const invCenterY = 108;

    for (let s = 0; s < drawCount; s++) {
        const cy = areaTop + s * rowStep + rowStep / 2;
        const yTop = cy - modBoxH / 2;
        stringsSvg += `<text x="12" y="${(cy + 3).toFixed(1)}" font-size="7.5" font-weight="bold" fill="#1e293b">S${String(s + 1).padStart(2, '0')}</text>`;
        let lastX = 32;
        for (let m = 0; m < visibleMods; m++) {
            const mx = 32 + m * (modBoxW + 2);
            stringsSvg += `<rect x="${mx.toFixed(1)}" y="${yTop.toFixed(1)}" width="${modBoxW.toFixed(1)}" height="${modBoxH.toFixed(1)}" fill="#dcfce7" stroke="#15803d" stroke-width="0.9" rx="1"/>`;
            lastX = mx + modBoxW;
        }
        if (modPorString > visibleMods) {
            stringsSvg += `<text x="${(lastX + 4).toFixed(1)}" y="${(cy + 3).toFixed(1)}" font-size="7" fill="#166534" font-weight="bold">(${modPorString}x)</text>`;
            lastX += 24;
        }
        // Linha CC da string até o barramento
        stringsSvg += `<polyline points="${(lastX + 2).toFixed(1)},${cy.toFixed(1)} ${busX},${cy.toFixed(1)} ${busX},${invCenterY}" fill="none" stroke="#dc2626" stroke-width="1.3" stroke-dasharray="4,2"/>`;
    }

    if (hasOverflow) {
        const cy = areaTop + drawCount * rowStep + rowStep / 2;
        stringsSvg += `<text x="120" y="${(cy + 3).toFixed(1)}" font-size="8" font-weight="bold" fill="#15803d" text-anchor="middle">+ ${stringsQtd - drawCount} string(s) de ${modPorString} módulos cada</text>`;
    }

    return `
        <svg viewBox="0 0 760 220" width="100%" style="max-height:220px; width:100%; display:block; font-family: Arial, sans-serif;" xmlns="http://www.w3.org/2000/svg">
            <!-- Título interno -->
            <text x="125" y="16" font-size="8.5" font-weight="bold" fill="#166534" text-anchor="middle">ARRANJO FV (${stringsQtd} STRINGS — ${modQtd}x ${modMarca} ${modPot}Wp)</text>
            <rect x="6" y="22" width="232" height="172" rx="4" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"/>

            ${stringsSvg}

            <!-- Circuito CC -> Inversor -->
            <line x1="${busX}" y1="${invCenterY}" x2="310" y2="${invCenterY}" stroke="#dc2626" stroke-width="2" stroke-dasharray="5,2"/>
            <text x="279" y="${invCenterY - 6}" font-size="7.2" font-weight="bold" fill="#dc2626" text-anchor="middle">CC ${caboCC}mm²</text>

            <!-- INVERSOR -->
            <rect x="310" y="76" width="110" height="64" rx="4" fill="#eff6ff" stroke="#1d4ed8" stroke-width="1.6"/>
            <text x="365" y="95" font-size="8.5" font-weight="bold" fill="#1e3a8a" text-anchor="middle">INVERSOR</text>
            <text x="365" y="109" font-size="7.5" fill="#1e40af" text-anchor="middle">${invQtd}x ${invMarca} ${invModelo}</text>
            <text x="365" y="123" font-size="8" font-weight="bold" fill="#1d4ed8" text-anchor="middle">${calcPot.totalKwStr} kW</text>
            <!-- Aterramento do Inversor -->
            <line x1="365" y1="140" x2="365" y2="156" stroke="#16a34a" stroke-width="1.4"/>
            <line x1="355" y1="156" x2="375" y2="156" stroke="#16a34a" stroke-width="1.4"/>
            <line x1="359" y1="160" x2="371" y2="160" stroke="#16a34a" stroke-width="1.2"/>
            <line x1="363" y1="164" x2="367" y2="164" stroke="#16a34a" stroke-width="1"/>
            <text x="365" y="175" font-size="6.8" fill="#15803d" text-anchor="middle">PE</text>

            <!-- Circuito CA: Inversor -> QSS -->
            <line x1="420" y1="${invCenterY}" x2="462" y2="${invCenterY}" stroke="#16a34a" stroke-width="2.2"/>
            <text x="441" y="${invCenterY - 6}" font-size="7" font-weight="bold" fill="#15803d" text-anchor="middle">CA ${caboCA}mm²</text>

            <!-- QSS / Proteção CA -->
            <rect x="462" y="84" width="76" height="48" rx="3" fill="#f0fdf4" stroke="#15803d" stroke-width="1.4"/>
            <text x="500" y="103" font-size="8" font-weight="bold" fill="#14532d" text-anchor="middle">QSS / QCA</text>
            <text x="500" y="116" font-size="7" fill="#166534" text-anchor="middle">DJ ${curvaCA} ${disjCA}A</text>
            <text x="500" y="126" font-size="6.8" fill="#166534" text-anchor="middle">+ DPS CA</text>

            <!-- QSS -> QGBT -->
            <line x1="538" y1="${invCenterY}" x2="564" y2="${invCenterY}" stroke="#16a34a" stroke-width="2.2"/>

            <!-- QGBT -->
            <rect x="564" y="88" width="56" height="40" rx="3" fill="#fefce8" stroke="#a16207" stroke-width="1.4"/>
            <text x="592" y="111" font-size="8.5" font-weight="bold" fill="#854d0e" text-anchor="middle">QGBT</text>

            <!-- QGBT -> Ponto de Entrega -->
            <line x1="620" y1="${invCenterY}" x2="646" y2="${invCenterY}" stroke="#16a34a" stroke-width="2.2"/>

            <!-- PONTO DE ENTREGA (MEDIÇÃO ENEL) -->
            <rect x="646" y="76" width="106" height="64" rx="4" fill="#1e293b" stroke="#000" stroke-width="1.6"/>
            <text x="699" y="95" font-size="7.8" font-weight="bold" fill="#ffffff" text-anchor="middle">PONTO DE ENTREGA</text>
            <text x="699" y="109" font-size="7.2" fill="#fde047" text-anchor="middle">MEDIÇÃO ENEL (BT)</text>
            <text x="699" y="122" font-size="7" fill="#e2e8f0" text-anchor="middle">DJ ${disjEntrada}A | ${tensao}V</text>
            <text x="699" y="133" font-size="6.5" fill="#94a3b8" text-anchor="middle">${conexao}</text>

            <!-- Rodapé explicativo -->
            <text x="380" y="210" font-size="7.5" fill="#475569" text-anchor="middle">
                Fluxo de Geração: Arranjo Fotovoltaico (${modQtd} módulos) → Inversor (${calcPot.totalKwStr} kW) → Proteção CA (QSS) → QGBT → Ponto de Conexão ENEL CE
            </text>
        </svg>
    `;
}

/**
 * MODELO ENEL SIMPLIFICADO (5 PÁGINAS)
 * Baseado fielmente no modelo oficial fornecido pela Enel Distribuição Ceará:
 * "Projetos de Geração Distribuída - Memorial Descritivo"
 */
function gerarMemorialSimplificadoEnel(data) {
    const d = data || {};
    const clienteNome = (d.clienteNome || '').toUpperCase();
    const cidade = d.cidade || (d.cidadeDoc ? d.cidadeDoc.split('-')[0].trim() : 'Pacajus');
    const uf = (d.uf || 'CE').toUpperCase();
    const cidadeUf = `${cidade} - ${uf}`;
    const tipoFonte = d.tipoFonte || 'Solar Fotovoltaica';

    const invQtd = Math.max(1, parseInt(d.inversorQtd, 10) || 1);
    const invPotW = parseFloat(String(d.inversorPotencia || '6000').replace(',', '.')) || 6000;
    const potInvUnitKw = (invPotW / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
    const potInvTotalKw = ((invPotW * invQtd) / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 });

    const modQtd = parseInt(d.moduloQtd, 10) || (parseInt(d.stringsQtd || 2, 10) * parseInt(d.modulosPorString || 8, 10)) || 16;
    const modPotW = parseFloat(String(d.moduloPotencia || '600').replace(',', '.')) || 600;
    const potModTotalKwp = ((modQtd * modPotW) / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const cepIsUf = d.cep && d.cep.trim().length <= 2;
    const cepFmt = cepIsUf ? '' : (d.cep || '');
    const tipoConexao = (d.tipoConexao || 'MONOFÁSICA').toLowerCase();
    const tensaoAtend = d.tensaoAtendimento || '220';
    const disjEntrada = d.disjuntorEntrada || '32';
    const potDisponibilizada = d.potenciaSistema || potInvTotalKw;

    const figura1Html = d.imgCroquiLocalizacao
        ? `<div style="text-align:center; margin: 12px 0;">
               <img src="${d.imgCroquiLocalizacao}" alt="Localização da UC" style="max-width:100%; max-height:360px; border:1px solid #cbd5e1; border-radius:4px;">
           </div>`
        : ((typeof gerarPlantaSituacaoEmbutidaSVG === 'function')
            ? `<div style="border:1px solid #cbd5e1; border-radius:6px; padding:8px; background:#fff; margin: 12px 0;">
                   ${gerarPlantaSituacaoEmbutidaSVG(d, 0, 0, '100%', '330').replace('<svg ', '<svg style="max-height:330px; width:100%; display:block;" ')}
               </div>`
            : `<div style="border:1px dashed #94a3b8; padding:40px; text-align:center; color:#64748b; margin:12px 0;">[Inserir imagem de localização da UC]</div>`);

    const placaSvg = (typeof gerarPlacaSinalizacaoSVG === 'function')
        ? gerarPlacaSinalizacaoSVG()
        : `<div style="border:2px solid #000; background:#facc15; padding:24px; text-align:center; font-weight:bold;">CUIDADO – RISCO DE CHOQUE ELÉTRICO – GERAÇÃO PRÓPRIA</div>`;

    return `
        <div class="memorial-wrapper">
            <!-- PÁGINA 1: CAPA (MODELO ENEL) -->
            <div class="doc-page memorial-page">
                ${getHeaderHtml(1, d)}
                <div class="memorial-body" style="display:flex; flex-direction:column; justify-content:space-between; min-height: 225mm; text-align:center;">
                    <div style="margin-top: 25mm;">
                        <p style="font-size: 13pt; color: #334155; font-weight: bold; margin-bottom: 12mm;">Projetos de Geração Distribuída</p>
                        <h1 style="font-size: 24pt; color: #0f172a; margin-bottom: 6mm; letter-spacing: 0.5px;">Memorial Descritivo</h1>
                        <h2 style="font-size: 16pt; color: #1e3a8a; border: none; margin-bottom: 14mm;">Geração Distribuída — ${potInvTotalKw} kW</h2>
                        <p style="font-size: 11pt; color: #475569;">Sistema de Microgeração Distribuída Conectado à Rede da Enel Distribuição Ceará</p>
                    </div>

                    <div style="margin-bottom: 15mm; text-align:left; border-top: 1.5px solid #cbd5e1; padding-top: 14px; font-size: 11pt; line-height: 1.9;">
                        <div><strong>Cliente:</strong> ${clienteNome || '---'}</div>
                        <div><strong>Unidade Consumidora (UC):</strong> ${d.uc || '---'}</div>
                        <div><strong>Cidade/UF:</strong> ${cidadeUf}</div>
                        <div><strong>Responsável Técnico:</strong> ${d.tecnicoNome || '---'} — CFT/CRT: ${d.tecnicoRegistro || '---'}</div>
                        <div><strong>Empresa:</strong> ${d.empresaNome || '---'} (CNPJ: ${d.empresaCnpj || '---'})</div>
                    </div>
                </div>
                ${getFooterHtml(1)}
            </div>

            <!-- PÁGINA 2: SUMÁRIO -->
            <div class="doc-page memorial-page">
                ${getHeaderHtml(2, d)}
                <div class="memorial-body">
                    <h2 style="text-align:center; margin-bottom: 18px;">Sumário</h2>
                    <div class="sumario-list">
                        <div class="sumario-item main"><span>1 – Introdução</span><span class="dots"></span><span class="num">3</span></div>
                        <div class="sumario-item main"><span>2 – Base técnica</span><span class="dots"></span><span class="num">3</span></div>
                        <div class="sumario-item main"><span>3 – Responsabilidade técnica</span><span class="dots"></span><span class="num">3</span></div>
                        <div class="sumario-item main"><span>4 – Dados da unidade consumidora</span><span class="dots"></span><span class="num">3</span></div>
                        <div class="sumario-item main"><span>5 – Equipamentos utilizados</span><span class="dots"></span><span class="num">4</span></div>
                        <div class="sumario-item main"><span>6 – Padrão de entrada de energia</span><span class="dots"></span><span class="num">4</span></div>
                        <div class="sumario-item main"><span>7 – Sinalização de advertência</span><span class="dots"></span><span class="num">4</span></div>
                    </div>
                </div>
                ${getFooterHtml(2)}
            </div>

            <!-- PÁGINA 3: ITENS 1, 2, 3 E 4 -->
            <div class="doc-page memorial-page">
                ${getHeaderHtml(3, d)}
                <div class="memorial-body">
                    <h2>1 – Introdução</h2>
                    <p>Neste memorial descritivo apresentam-se os aspectos técnicos e legais de um sistema de geração de energia através de fonte <strong>${tipoFonte}</strong>, com potência nominal de geração de <strong>${potInvTotalKw} kW</strong>, a ser instalada em uma unidade consumidora conectada à rede da Enel Distribuição Ceará, na cidade de <strong>${cidadeUf}</strong>. Nos itens a seguir serão abordadas as características gerais do local da instalação e as características técnicas específicas do projeto.</p>

                    <h2>2 – Base técnica</h2>
                    <p>Para elaboração do projeto apresentado neste memorial tomou-se como base as seguintes normas e documentos técnicos:</p>
                    <ul class="normas-list">
                        <li>Resolução Normativa ANEEL nº 1.000/2021 e Lei nº 14.300/2022 (Marco Legal da Geração Distribuída);</li>
                        <li>PRODIST – Procedimentos de Distribuição de Energia Elétrica no Sistema Elétrico Nacional (Módulo 3);</li>
                        <li>ABNT NBR 5410 – Instalações Elétricas de Baixa Tensão;</li>
                        <li>ABNT NBR 16690 – Instalações Elétricas de Arranjos Fotovoltaicos – Requisitos de Projeto;</li>
                        <li>ABNT NBR 16274 – Sistemas Fotovoltaicos Conectados à Rede;</li>
                        <li>Norma Técnica ENEL ETA-020 – Conexão de Acessante à Rede de Distribuição com Sistema de Compensação de Energia – Geração Distribuída.</li>
                    </ul>

                    <h2>3 – Responsabilidade técnica</h2>
                    <ul class="normas-list">
                        <li><strong>Responsável Técnico:</strong> ${d.tecnicoNome || '---'}</li>
                        <li><strong>Registro Profissional (CFT/CRT):</strong> ${d.tecnicoRegistro || '---'} | <strong>CPF:</strong> ${d.tecnicoCpf || '---'}</li>
                        <li><strong>TRT / ART:</strong> Anexa ao processo de solicitação de acesso.</li>
                    </ul>

                    <h2>4 – Dados da unidade consumidora</h2>
                    <ul class="normas-list">
                        <li><strong>Titular:</strong> ${clienteNome || '---'} (CPF/CNPJ: ${d.clienteCpf || '---'})</li>
                        <li><strong>Nº da UC:</strong> ${d.uc || '---'}</li>
                        <li><strong>Endereço:</strong> ${d.endereco || '---'}, Nº ${d.numero || 'S/N'}</li>
                        <li><strong>Bairro:</strong> ${d.bairro || '---'}</li>
                        <li><strong>CEP:</strong> ${cepFmt || '---'}</li>
                        <li><strong>Cidade:</strong> ${cidadeUf}</li>
                        <li><strong>Coordenadas geográficas:</strong> Latitude ${d.latitude || '---'}° | Longitude ${d.longitude || '---'}°</li>
                        <li><strong>Potência disponibilizada à UC / Carga Instalada:</strong> ${potDisponibilizada} kW</li>
                    </ul>
                    <p>Apresenta-se na Figura 1 a localização da respectiva unidade consumidora onde será instalado o sistema de geração distribuída.</p>
                </div>
                ${getFooterHtml(3)}
            </div>

            <!-- PÁGINA 4: FIGURA 1 + ITENS 5, 6 E 7 -->
            <div class="doc-page memorial-page">
                ${getHeaderHtml(4, d)}
                <div class="memorial-body">
                    ${figura1Html}
                    <div class="figure-caption">Figura 1 – Localização da UC onde será instalada a GD.</div>

                    <h2>5 – Equipamentos utilizados</h2>
                    <p>O sistema de microgeração fotovoltaica será composto pelos seguintes equipamentos principais:</p>
                    <table class="memorial-table" style="margin-bottom: 10px;">
                        <tr>
                            <th style="width:24%;">Equipamento</th>
                            <th style="width:12%; text-align:center;">Qtd.</th>
                            <th style="width:24%;">Fabricante / Modelo</th>
                            <th style="width:40%;">Especificações Principais</th>
                        </tr>
                        <tr>
                            <td><strong>Módulo Fotovoltaico</strong></td>
                            <td style="text-align:center;">${modQtd}</td>
                            <td>${d.moduloMarca || '---'} / ${d.moduloModelo || '---'}</td>
                            <td>Potência unitária: ${d.moduloPotencia || '600'} Wp | Total: <strong>${potModTotalKwp} kWp</strong> (${d.stringsQtd || 2} strings)</td>
                        </tr>
                        <tr>
                            <td><strong>Inversor Interativo</strong></td>
                            <td style="text-align:center;">${invQtd}</td>
                            <td>${d.inversorMarca || '---'} / ${d.inversorModelo || '---'}</td>
                            <td>Potência nominal: ${potInvUnitKw} kW | Total: <strong>${potInvTotalKw} kW</strong> | Saída: ${d.inversorVSaida || tensaoAtend}V (${d.inversorTipoSaida || d.tipoConexao || 'MONOFÁSICA'})</td>
                        </tr>
                        <tr>
                            <td><strong>Proteção CA (QSS)</strong></td>
                            <td style="text-align:center;">1</td>
                            <td>Disjuntor + DPS Classe II</td>
                            <td>Disjuntor Curva ${d.curvaDisjuntorCA || 'C'} ${d.disjuntorCA || '32'}A | ${d.dpsCA || 'DPS Classe II 275V 20/40kA'}</td>
                        </tr>
                    </table>

                    <h2>6 – Padrão de entrada de energia</h2>
                    <p>O padrão de entrada de energia elétrica instalado na unidade consumidora possui um disjuntor geral de <strong>${disjEntrada} A</strong>. O tipo de conexão do cliente é <strong>${tipoConexao}</strong>, atendido pela tensão nominal de <strong>${tensaoAtend} V</strong>, com ramal de entrada do tipo <strong>${(d.tipoRamal || 'Aéreo').toLowerCase()}</strong>.</p>

                    <h2>7 – Sinalização de advertência</h2>
                    <p>Será instalada uma placa de advertência conforme especificação da norma da concessionária ENEL <em>Conexão de Acessante à Rede de Distribuição com Sistema de Compensação de Energia – Geração Distribuída ETA-020</em> com os seguintes dizeres: <strong>“CUIDADO – RISCO DE CHOQUE ELÉTRICO – GERAÇÃO PRÓPRIA”</strong>. A placa de advertência deverá ser confeccionada em PVC com espessura mínima de 1 mm e conforme modelo apresentado na Figura 2.</p>
                </div>
                ${getFooterHtml(4)}
            </div>

            <!-- PÁGINA 5: FIGURA 2 (PLACA DE ADVERTÊNCIA) -->
            <div class="doc-page memorial-page">
                ${getHeaderHtml(5, d)}
                <div class="memorial-body" style="display:flex; flex-direction:column; justify-content:center; align-items:center; min-height: 200mm;">
                    <div style="width: 100%; max-width: 480px; margin: 0 auto;">
                        ${placaSvg}
                    </div>
                    <div class="figure-caption" style="margin-top: 14px;">Figura 2 – Placa de advertência de geração própria (Norma ENEL ETA-020).</div>
                </div>
                ${getFooterHtml(5)}
            </div>
        </div>
    `;
}
