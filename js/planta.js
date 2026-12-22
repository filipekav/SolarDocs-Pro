/**
 * Gerador de Planta de Situação Técnica (Folha A2 - 594mm x 420mm)
 * Desenho vetorial estilo CAD (Planta Baixa) conforme exigência da Enel CE:
 * - Limite da propriedade com arruamento (meio de quadra, esquina direita ou esquerda)
 * - Cotas do terreno (largura x comprimento), Rosa dos Ventos rotacionável
 * - Rede BT Enel, postes (com nº opcional) e ramal de entrada (aéreo ou subterrâneo)
 * - Localização dos painéis (telhado, solo ou carport), inversor(es), QSS, QGBT e Medição Enel
 * - Trajeto dos eletrodutos CC e CA, Legenda Técnica, Notas e Carimbo ABNT
 */

function gerarPlantaSituacaoA2(data) {
    const d = data || {};
    const calcPot = (typeof calcularPotenciaNominalInversor === 'function')
        ? calcularPotenciaNominalInversor(d)
        : {
            totalKw: (parseFloat(d.inversorPotencia || 6000) * parseInt(d.inversorQtd || 1, 10)) / 1000,
            totalKwStr: String((parseFloat(d.inversorPotencia || 6000) * parseInt(d.inversorQtd || 1, 10)) / 1000).replace('.', ',')
        };

    const modQtd = Math.max(1, parseInt(d.moduloQtd, 10) || (parseInt(d.stringsQtd || 2, 10) * parseInt(d.modulosPorString || 8, 10)) || 16);
    const modPot = parseFloat(String(d.moduloPotencia || '600').replace(',', '.')) || 600;
    const potModulosKwp = ((modQtd * modPot) / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const invQtd = Math.max(1, parseInt(d.inversorQtd, 10) || 1);
    const invMarca = d.inversorMarca || 'SAJ';
    const invModelo = d.inversorModelo || '';
    const modMarca = d.moduloMarca || 'TSUN';

    // Parâmetros configuráveis da Planta
    const tipoLote = d.plantaTipoLote || 'meio_quadra'; // 'meio_quadra' | 'esquina_direita' | 'esquina_esquerda'
    const ruaLateral = (d.plantaRuaLateral || 'RUA LATERAL / TRANSVERSAL').toUpperCase();
    const larguraM = (d.plantaLargura || '').trim();
    const comprimentoM = (d.plantaComprimento || '').trim();
    const norteAng = parseInt(d.plantaNorte || '0', 10) || 0;
    const localModulos = d.plantaLocalModulos || 'telhado'; // 'telhado' | 'solo' | 'carport'
    const ladoMedicao = d.plantaLadoMedicao || 'direita'; // 'esquerda' | 'centro' | 'direita'
    const ladoInversor = d.plantaLadoInversor || 'junto_medicao'; // 'esquerda' | 'centro' | 'direita' | 'junto_medicao'
    const ladoPoste = d.plantaLadoPoste || ladoMedicao; // 'esquerda' | 'centro' | 'direita'
    const ladoRede = d.plantaLadoRede || 'mesmo_lado'; // 'mesmo_lado' | 'lado_oposto'
    const numPoste = (d.plantaNumPoste || '').trim();

    const ruaPrincipal = (d.endereco || 'RUA / AVENIDA PRINCIPAL').toUpperCase();
    const numeroImovel = d.numero || 'S/N';
    const bairro = (d.bairro || '').toUpperCase();
    const cidade = (d.cidade || '').toUpperCase();
    const uf = (d.uf || 'CE').toUpperCase();
    const enderecoCompleto = `${ruaPrincipal}, Nº ${numeroImovel}${bairro ? ' - ' + bairro : ''} - ${cidade}/${uf}`;

    const tipoRamal = (d.tipoRamal || 'Aéreo').toUpperCase();
    const isSubterraneo = tipoRamal.includes('SUBTERR');
    const tipoConexao = (d.tipoConexao || 'TRIFÁSICA').toUpperCase();
    const tensao = d.tensaoAtendimento || '380';
    const disjEntrada = d.disjuntorEntrada || '63';
    const disjCA = d.disjuntorCA || '32';
    const curvaCA = d.curvaDisjuntorCA || 'C';
    const caboCC = d.caboCCPos || '4,0';
    const caboCA = d.caboCAFase || '6,0';

    const lat = d.latitude || '---';
    const lng = d.longitude || '---';
    const dataBR = (typeof formatDateBR === 'function') ? formatDateBR(d.dataProjeto) : (d.dataProjeto || '');
    const logoSrc = d.logoEmpresa || ((typeof ASSETS !== 'undefined' && ASSETS.LOGO_JPEG) ? ASSETS.LOGO_JPEG : 'logo.jpeg');

    // Posições X dos componentes
    const mapPosX = (lado) => (lado === 'esquerda' ? 235 : (lado === 'centro' ? 425 : 615));
    const medX = mapPosX(ladoMedicao);
    const qgbtX = medX;
    const qgbtY = 400;

    const invSide = ladoInversor === 'junto_medicao' ? ladoMedicao : ladoInversor;
    const invX = mapPosX(invSide);
    const invY = 285;
    const qssX = invX;
    const qssY = 342;

    const posteRamalX = ladoPoste === 'esquerda' ? 190 : (ladoPoste === 'centro' ? 425 : 655);

    // Geração da grade de módulos fotovoltaicos
    let cols = Math.ceil(Math.sqrt(modQtd * 1.8));
    if (cols < 4) cols = 4;
    if (cols > 12) cols = 12;
    const rows = Math.ceil(modQtd / cols);
    const areaX = 270;
    const areaY = 135;
    const areaW = 310;
    const areaH = 105;
    const gap = 3;
    const cellW = Math.min(28, (areaW - (cols - 1) * gap) / cols);
    const cellH = Math.min(32, (areaH - (rows - 1) * gap) / rows);
    const totalGridW = cols * cellW + (cols - 1) * gap;
    const totalGridH = rows * cellH + (rows - 1) * gap;
    const startX = areaX + (areaW - totalGridW) / 2;
    const startY = areaY + (areaH - totalGridH) / 2;

    let modulosSvg = '';
    let count = 0;
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            if (count >= modQtd) break;
            const mx = startX + c * (cellW + gap);
            const my = startY + r * (cellH + gap);
            modulosSvg += `
                <rect x="${mx.toFixed(1)}" y="${my.toFixed(1)}" width="${cellW.toFixed(1)}" height="${cellH.toFixed(1)}"
                      fill="#dbeafe" stroke="#1d4ed8" stroke-width="0.9" />
                <line x1="${(mx + cellW / 2).toFixed(1)}" y1="${my.toFixed(1)}" x2="${(mx + cellW / 2).toFixed(1)}" y2="${(my + cellH).toFixed(1)}"
                      stroke="#93c5fd" stroke-width="0.4" />
                <line x1="${mx.toFixed(1)}" y1="${(my + cellH / 2).toFixed(1)}" x2="${(mx + cellW).toFixed(1)}" y2="${(my + cellH / 2).toFixed(1)}"
                      stroke="#93c5fd" stroke-width="0.4" />
            `;
            count++;
        }
    }

    // Labels da área de instalação conforme escolha
    const localLabel = localModulos === 'solo'
        ? 'ÁREA DE INSTALAÇÃO EM SOLO (USINA SOLAR DE SOLO)'
        : (localModulos === 'carport' ? 'ESTRUTURA DE GARAGEM / CARPORT SOLAR' : 'PROJEÇÃO DA COBERTURA / TELHADO');
    const localFill = localModulos === 'solo' ? '#f0fdf4' : 'url(#hatchRoof)';

    // Laterais esquerda e direita (lote vizinho ou rua de esquina)
    const leftSideSvg = tipoLote === 'esquina_esquerda' ? `
        <rect x="55" y="30" width="95" height="575" fill="#f1f5f9" stroke="none" />
        <line x1="55" y1="30" x2="55" y2="605" stroke="#0f172a" stroke-width="1.5" />
        <line x1="150" y1="30" x2="150" y2="510" stroke="#0f172a" stroke-width="1.5" />
        <line x1="138" y1="30" x2="138" y2="510" stroke="#64748b" stroke-width="0.8" stroke-dasharray="4,3" />
        <line x1="100" y1="40" x2="100" y2="500" stroke="#94a3b8" stroke-width="1" stroke-dasharray="10,8" />
        <text x="95" y="280" font-size="9.5" font-weight="bold" fill="#334155" text-anchor="middle" transform="rotate(-90 95 280)">${ruaLateral}</text>
        <text x="144" y="280" font-size="6.5" fill="#64748b" text-anchor="middle" transform="rotate(-90 144 280)">PASSEIO</text>
    ` : `
        <rect x="55" y="70" width="110" height="405" fill="#fafafa" stroke="#94a3b8" stroke-width="0.8" stroke-dasharray="5,4" />
        <text x="110" y="275" font-size="8" fill="#94a3b8" text-anchor="middle" transform="rotate(-90 110 275)">LOTE VIZINHO</text>
    `;

    const rightSideSvg = (tipoLote === 'esquina_direita' || tipoLote === 'esquina') ? `
        <rect x="700" y="30" width="90" height="575" fill="#f1f5f9" stroke="none" />
        <line x1="700" y1="30" x2="700" y2="510" stroke="#0f172a" stroke-width="1.5" />
        <line x1="712" y1="30" x2="712" y2="510" stroke="#64748b" stroke-width="0.8" stroke-dasharray="4,3" />
        <line x1="745" y1="40" x2="745" y2="500" stroke="#94a3b8" stroke-width="1" stroke-dasharray="10,8" />
        <line x1="790" y1="30" x2="790" y2="605" stroke="#0f172a" stroke-width="1.5" />
        <text x="752" y="280" font-size="9.5" font-weight="bold" fill="#334155" text-anchor="middle" transform="rotate(-90 752 280)">${ruaLateral}</text>
        <text x="706" y="280" font-size="6.5" fill="#64748b" text-anchor="middle" transform="rotate(-90 706 280)">PASSEIO</text>
    ` : `
        <rect x="685" y="70" width="95" height="405" fill="#fafafa" stroke="#94a3b8" stroke-width="0.8" stroke-dasharray="5,4" />
        <text x="732" y="275" font-size="8" fill="#94a3b8" text-anchor="middle" transform="rotate(-90 732 275)">LOTE VIZINHO</text>
    `;

    // Cotas do terreno (se preenchidas)
    const cotaFrenteSvg = larguraM ? `
        <text x="425" y="470" font-size="8" font-weight="bold" fill="#0f172a" text-anchor="middle">FRENTE: ${larguraM} m</text>
    ` : '';
    const cotaFundoLabel = comprimentoM ? `DIVISA LATERAL (${comprimentoM} m)` : 'DIVISA LATERAL';

    // Trajeto CA entre QSS e QGBT (se inversor e medição estiverem em lados diferentes)
    const trajetoCaSvg = qssX === qgbtX
        ? `<line x1="${qssX}" y1="${qssY + 14}" x2="${qgbtX}" y2="${qgbtY - 14}" stroke="#16a34a" stroke-width="2.4" />`
        : `<polyline points="${qssX},${qssY + 14} ${qssX},${qgbtY} ${qgbtX},${qgbtY}" fill="none" stroke="#16a34a" stroke-width="2.4" />`;

    const posteLabel = (pos) => {
        if (pos === ladoPoste && numPoste) return `POSTE Nº ${numPoste}`;
        return 'POSTE BT';
    };

    const isRedeOposta = ladoRede === 'lado_oposto';
    const redeY = isRedeOposta ? 590 : 522;
    const redeLabelY = isRedeOposta ? 579 : 534;
    const posteLabelY = isRedeOposta ? 603 : 541;
    const ruaNomeY = isRedeOposta ? 536 : 576;
    const ruaBairroY = isRedeOposta ? 549 : 592;
    const ramalStartY = isRedeOposta ? 583 : 515;
    const ramalLabelY = isRedeOposta ? 530 : 505;

    return `
        <div class="planta-a2-page" style="width: 100%; max-width: none; aspect-ratio: 594 / 420; height: auto; min-height: 0; background: #fff; padding: 0; margin: 0 auto; box-shadow: 0 4px 16px rgba(0,0,0,0.12); overflow: hidden; transform-origin: top left;">
            <svg id="plantaSituacaoSvg" viewBox="0 0 1188 840" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" style="display:block; background:#fff; font-family: Arial, Helvetica, sans-serif;">
                <defs>
                    <pattern id="hatchRoof" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                        <line x1="0" y1="0" x2="0" y2="8" stroke="#e2e8f0" stroke-width="1" />
                    </pattern>
                </defs>

                <!-- MARGEM TÉCNICA ABNT FOLHA A2 (594 x 420 mm) -->
                <rect x="10" y="10" width="1168" height="820" fill="none" stroke="#000" stroke-width="1" />
                <rect x="28" y="18" width="1142" height="804" fill="none" stroke="#000" stroke-width="2" />

                <!-- TÍTULO DA PRANCHA NO TOPO -->
                <text x="45" y="42" font-size="14" font-weight="bold" fill="#0f172a">PLANTA DE SITUAÇÃO E LOCALIZAÇÃO — SISTEMA FOTOVOLTAICO CONECTADO À REDE (BT)</text>
                <text x="45" y="57" font-size="9" fill="#475569">DESENHO TÉCNICO SEM ESCALA (S/E) — DESTAQUE DOS COMPONENTES DE GERAÇÃO E PONTO DE CONEXÃO COM A DISTRIBUIDORA ENEL CE</text>
                <line x1="40" y1="63" x2="795" y2="63" stroke="#cbd5e1" stroke-width="1" />

                <!-- LATERAIS (VIZINHOS OU ESQUINA) -->
                ${leftSideSvg}
                ${rightSideSvg}

                <!-- LIMITE DA PROPRIEDADE (TERRENO DA UC) -->
                <rect x="165" y="70" width="520" height="405" fill="#ffffff" stroke="#000000" stroke-width="2.4" />
                <text x="425" y="88" font-size="9.5" font-weight="bold" fill="#0f172a" text-anchor="middle">
                    LIMITE DA PROPRIEDADE (UC: ${d.uc || '---'}) — ${d.clienteNome || 'TITULAR DA UC'}
                </text>
                <text x="174" y="275" font-size="7.5" fill="#64748b" text-anchor="middle" transform="rotate(-90 174 275)">${cotaFundoLabel}</text>
                <text x="676" y="275" font-size="7.5" fill="#64748b" text-anchor="middle" transform="rotate(-90 676 275)">${cotaFundoLabel}</text>
                ${cotaFrenteSvg}

                <!-- ÁREA DE INSTALAÇÃO DOS PAINÉIS -->
                <rect x="215" y="105" width="420" height="315" fill="${localFill}" stroke="#334155" stroke-width="1.6" ${localModulos === 'solo' ? 'stroke-dasharray="6,4"' : ''} />
                <text x="425" y="122" font-size="8.5" font-weight="bold" fill="#334155" text-anchor="middle">${localLabel}</text>

                <!-- ARRANJO DE PAINÉIS FOTOVOLTAICOS -->
                <rect x="${(startX - 6).toFixed(1)}" y="${(startY - 6).toFixed(1)}" width="${(totalGridW + 12).toFixed(1)}" height="${(totalGridH + 12).toFixed(1)}"
                      fill="none" stroke="#1d4ed8" stroke-width="1.2" stroke-dasharray="4,2" />
                ${modulosSvg}
                <rect x="300" y="${(startY + totalGridH + 8).toFixed(1)}" width="250" height="18" rx="3" fill="#eff6ff" stroke="#1d4ed8" stroke-width="0.9" />
                <text x="425" y="${(startY + totalGridH + 20).toFixed(1)}" font-size="8.2" font-weight="bold" fill="#1e3a8a" text-anchor="middle">
                    ARRANJO FV: ${modQtd}x ${modMarca} ${modPot}Wp (${potModulosKwp} kWp)
                </text>

                <!-- ELETRODUTO CC (PAINÉIS -> INVERSOR) -->
                <polyline points="425,${(startY + totalGridH + 26).toFixed(1)} 425,${invY} ${invX},${invY}"
                          fill="none" stroke="#dc2626" stroke-width="2.2" stroke-dasharray="6,3" />
                <text x="${((425 + invX) / 2).toFixed(1)}" y="${invY + 13}" font-size="7.2" font-weight="bold" fill="#dc2626" text-anchor="middle">
                    CIRCUITO CC (${caboCC} mm²)
                </text>

                <!-- INVERSOR FOTOVOLTAICO -->
                <rect x="${invX - 38}" y="${invY - 18}" width="76" height="36" rx="3" fill="#fef2f2" stroke="#b91c1c" stroke-width="1.6" />
                <text x="${invX}" y="${invY - 3}" font-size="8" font-weight="bold" fill="#991b1b" text-anchor="middle">INVERSOR</text>
                <text x="${invX}" y="${invY + 9}" font-size="6.8" fill="#7f1d1d" text-anchor="middle">${invQtd}x ${calcPot.totalKwStr} kW</text>

                <!-- ELETRODUTO CA (INVERSOR -> QSS -> QGBT -> MEDIÇÃO ENEL) -->
                <line x1="${invX}" y1="${invY + 18}" x2="${qssX}" y2="${qssY - 14}" stroke="#16a34a" stroke-width="2.4" />
                ${trajetoCaSvg}
                <line x1="${qgbtX}" y1="${qgbtY + 14}" x2="${medX}" y2="458" stroke="#16a34a" stroke-width="2.6" />
                <text x="${qssX + 42}" y="${qssY + 26}" font-size="7.2" font-weight="bold" fill="#15803d" text-anchor="start">
                    CIRCUITO CA (${caboCA} mm²)
                </text>

                <!-- QSS / PROTEÇÃO CA -->
                <rect x="${qssX - 34}" y="${qssY - 14}" width="68" height="28" rx="2" fill="#f0fdf4" stroke="#15803d" stroke-width="1.4" />
                <text x="${qssX}" y="${qssY - 1}" font-size="7.5" font-weight="bold" fill="#14532d" text-anchor="middle">QSS / QCA</text>
                <text x="${qssX}" y="${qssY + 9}" font-size="6.5" fill="#166534" text-anchor="middle">DJ ${curvaCA} ${disjCA}A + DPS</text>

                <!-- QGBT -->
                <rect x="${qgbtX - 30}" y="${qgbtY - 14}" width="60" height="28" rx="2" fill="#fefce8" stroke="#a16207" stroke-width="1.4" />
                <text x="${qgbtX}" y="${qgbtY + 3}" font-size="8" font-weight="bold" fill="#854d0e" text-anchor="middle">QGBT</text>

                <!-- PONTO DE CONEXÃO ENEL (PADRÃO DE MEDIÇÃO NO LIMITE FRONTAL) -->
                <rect x="${medX - 44}" y="458" width="88" height="32" rx="2" fill="#1e293b" stroke="#000" stroke-width="1.6" />
                <text x="${medX}" y="472" font-size="7.5" font-weight="bold" fill="#ffffff" text-anchor="middle">MEDIÇÃO ENEL</text>
                <text x="${medX}" y="483" font-size="6.5" fill="#fde047" text-anchor="middle">PONTO DE CONEXÃO (DJ ${disjEntrada}A)</text>

                <!-- CALÇADA E ARRUAMENTO FRONTAL -->
                <rect x="55" y="475" width="735" height="35" fill="#f8fafc" stroke="#64748b" stroke-width="1" />
                <text x="115" y="496" font-size="7.5" fill="#64748b" text-anchor="middle">PASSEIO / CALÇADA</text>

                <rect x="55" y="510" width="735" height="95" fill="#f1f5f9" stroke="#0f172a" stroke-width="1.5" />
                <line x1="65" y1="557" x2="780" y2="557" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="14,10" />
                <text x="425" y="${ruaNomeY}" font-size="11.5" font-weight="bold" fill="#1e293b" text-anchor="middle">${ruaPrincipal}</text>
                <text x="425" y="${ruaBairroY}" font-size="8" fill="#475569" text-anchor="middle">${bairro ? bairro + ' — ' : ''}${cidade} / ${uf}</text>

                <!-- REDE DE DISTRIBUIÇÃO BT ENEL -->
                <line x1="75" y1="${redeY}" x2="770" y2="${redeY}" stroke="#0284c7" stroke-width="2" />
                <text x="305" y="${redeLabelY}" font-size="7.5" font-weight="bold" fill="#0369a1" text-anchor="middle">REDE DE DISTRIBUIÇÃO BT ENEL (${tensao}V — ${tipoConexao})</text>

                <!-- POSTES ENEL -->
                <circle cx="190" cy="${redeY}" r="7" fill="${ladoPoste === 'esquerda' ? '#e0f2fe' : '#ffffff'}" stroke="#0284c7" stroke-width="2" />
                <circle cx="190" cy="${redeY}" r="2.5" fill="#0284c7" />
                <text x="190" y="${posteLabelY}" font-size="6.5" font-weight="${ladoPoste === 'esquerda' ? 'bold' : 'normal'}" fill="#0369a1" text-anchor="middle">${posteLabel('esquerda')}</text>

                <circle cx="425" cy="${redeY}" r="7" fill="${ladoPoste === 'centro' ? '#e0f2fe' : '#ffffff'}" stroke="#0284c7" stroke-width="2" />
                <circle cx="425" cy="${redeY}" r="2.5" fill="#0284c7" />
                <text x="425" y="${posteLabelY}" font-size="6.5" font-weight="${ladoPoste === 'centro' ? 'bold' : 'normal'}" fill="#0369a1" text-anchor="middle">${posteLabel('centro')}</text>

                <circle cx="655" cy="${redeY}" r="7" fill="${ladoPoste === 'direita' ? '#e0f2fe' : '#ffffff'}" stroke="#0284c7" stroke-width="2" />
                <circle cx="655" cy="${redeY}" r="2.5" fill="#0284c7" />
                <text x="655" y="${posteLabelY}" font-size="6.5" font-weight="${ladoPoste === 'direita' ? 'bold' : 'normal'}" fill="#0369a1" text-anchor="middle">${posteLabel('direita')}</text>

                <!-- RAMAL DE ENTRADA -->
                <line x1="${posteRamalX}" y1="${ramalStartY}" x2="${medX}" y2="490" stroke="#ea580c" stroke-width="2.6" ${isSubterraneo ? 'stroke-dasharray="5,3"' : ''} />
                <text x="${((posteRamalX + medX) / 2) + 42}" y="${ramalLabelY}" font-size="7.2" font-weight="bold" fill="#c2410c" text-anchor="start">
                    RAMAL ${tipoRamal}
                </text>

                <!-- ROSA DOS VENTOS (ROTACIONÁVEL) -->
                <g transform="translate(860, 125) rotate(${norteAng})">
                    <circle cx="0" cy="0" r="34" fill="#fff" stroke="#0f172a" stroke-width="1.2" />
                    <polygon points="0,-28 7,0 0,-6 -7,0" fill="#0f172a" />
                    <polygon points="0,28 7,0 0,6 -7,0" fill="#cbd5e1" stroke="#0f172a" stroke-width="0.6" />
                    <text x="0" y="-38" font-size="11" font-weight="bold" fill="#0f172a" text-anchor="middle">N</text>
                    <text x="0" y="45" font-size="8" fill="#64748b" text-anchor="middle">S</text>
                    <text x="42" y="3" font-size="8" fill="#64748b" text-anchor="middle">L</text>
                    <text x="-42" y="3" font-size="8" fill="#64748b" text-anchor="middle">O</text>
                </g>

                <!-- QUADRO DE COORDENADAS GEOGRÁFICAS -->
                <rect x="920" y="82" width="235" height="86" fill="#f8fafc" stroke="#0f172a" stroke-width="1.2" />
                <rect x="920" y="82" width="235" height="20" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.2" />
                <text x="1037" y="96" font-size="8.5" font-weight="bold" fill="#0f172a" text-anchor="middle">COORDENADAS DO PONTO DE CONEXÃO</text>
                <text x="932" y="122" font-size="8.5" fill="#1e293b"><tspan font-weight="bold">Latitude:</tspan> ${lat}°</text>
                <text x="932" y="140" font-size="8.5" fill="#1e293b"><tspan font-weight="bold">Longitude:</tspan> ${lng}°</text>
                <text x="932" y="158" font-size="7.5" fill="#64748b">Sistema Geodésico: SIRGAS 2000 / WGS84</text>

                <!-- LEGENDA TÉCNICA -->
                <rect x="815" y="190" width="340" height="225" fill="#ffffff" stroke="#0f172a" stroke-width="1.2" />
                <rect x="815" y="190" width="340" height="22" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.2" />
                <text x="985" y="205" font-size="9" font-weight="bold" fill="#0f172a" text-anchor="middle">LEGENDA TÉCNICA</text>

                <rect x="830" y="224" width="24" height="14" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1" />
                <text x="864" y="234" font-size="8.2" fill="#0f172a">Módulos Fotovoltaicos (${modQtd}x ${modPot}Wp = ${potModulosKwp} kWp)</text>

                <rect x="830" y="248" width="24" height="14" fill="#fef2f2" stroke="#b91c1c" stroke-width="1.2" />
                <text x="864" y="258" font-size="8.2" fill="#0f172a">Inversor(es) (${invQtd}x ${invMarca} ${invModelo} — ${calcPot.totalKwStr} kW)</text>

                <rect x="830" y="272" width="24" height="14" fill="#f0fdf4" stroke="#15803d" stroke-width="1.2" />
                <text x="864" y="282" font-size="8.2" fill="#0f172a">QSS / Proteção CA (Disjuntor ${curvaCA} ${disjCA}A + DPS)</text>

                <rect x="830" y="296" width="24" height="14" fill="#fefce8" stroke="#a16207" stroke-width="1.2" />
                <text x="864" y="306" font-size="8.2" fill="#0f172a">QGBT (Quadro Geral de Baixa Tensão)</text>

                <rect x="830" y="320" width="24" height="14" fill="#1e293b" stroke="#000" stroke-width="1.2" />
                <text x="864" y="330" font-size="8.2" fill="#0f172a">Ponto de Conexão Enel / Padrão de Medição (DJ ${disjEntrada}A)</text>

                <line x1="830" y1="350" x2="854" y2="350" stroke="#dc2626" stroke-width="2.2" stroke-dasharray="5,2" />
                <text x="864" y="353" font-size="8.2" fill="#0f172a">Eletroduto / Circuito CC (${caboCC} mm² — 1,5 kV)</text>

                <line x1="830" y1="372" x2="854" y2="372" stroke="#16a34a" stroke-width="2.4" />
                <text x="864" y="375" font-size="8.2" fill="#0f172a">Eletroduto / Circuito CA (${caboCA} mm² — ${tensao}V)</text>

                <line x1="830" y1="394" x2="854" y2="394" stroke="#0284c7" stroke-width="2" />
                <text x="864" y="397" font-size="8.2" fill="#0f172a">Rede de Distribuição BT Enel / Ramal ${tipoRamal}</text>

                <!-- NOTAS TÉCNICAS -->
                <rect x="815" y="430" width="340" height="175" fill="#ffffff" stroke="#0f172a" stroke-width="1.2" />
                <rect x="815" y="430" width="340" height="22" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.2" />
                <text x="985" y="445" font-size="9" font-weight="bold" fill="#0f172a" text-anchor="middle">NOTAS TÉCNICAS</text>
                <text x="826" y="468" font-size="7.8" fill="#1e293b">1. Planta elaborada conforme normas ABNT NBR 5410, NBR 16690</text>
                <text x="836" y="480" font-size="7.8" fill="#1e293b">e padrões técnicos da distribuidora ENEL CE.</text>
                <text x="826" y="498" font-size="7.8" fill="#1e293b">2. O padrão de medição bidirecional encontra-se no limite frontal</text>
                <text x="836" y="510" font-size="7.8" fill="#1e293b">da propriedade, com livre acesso pela via pública.</text>
                <text x="826" y="528" font-size="7.8" fill="#1e293b">3. Será instalada placa de advertência "CUIDADO – RISCO DE</text>
                <text x="836" y="540" font-size="7.8" fill="#1e293b">CHOQUE ELÉTRICO – GERAÇÃO PRÓPRIA" junto ao medidor.</text>
                <text x="826" y="558" font-size="7.8" fill="#1e293b">4. Aterramento interligado ao barramento PE da edificação</text>
                <text x="836" y="570" font-size="7.8" fill="#1e293b">conforme NBR 5410 (cabo terra ${d.caboTerra || '4,0'} mm²).</text>
                <text x="826" y="588" font-size="7.8" fill="#1e293b">5. Potência Nominal de Geração: ${calcPot.totalKwStr} kW | Carga UC: ${d.potenciaSistema || calcPot.totalKwStr} kW.</text>

                <!-- CARIMBO TÉCNICO ABNT -->
                <g transform="translate(590, 630)">
                    <rect x="0" y="0" width="580" height="192" fill="#ffffff" stroke="#000" stroke-width="1.8" />
                    <rect x="0" y="0" width="150" height="82" fill="#fff" stroke="#000" stroke-width="1" />
                    <image href="${logoSrc}" x="8" y="8" width="134" height="66" preserveAspectRatio="xMidYMid meet" />

                    <rect x="150" y="0" width="430" height="82" fill="#fff" stroke="#000" stroke-width="1" />
                    <text x="160" y="20" font-size="11" font-weight="bold" fill="#0f172a">${d.empresaNome || 'NOVA ENERGY LTDA'}</text>
                    <text x="160" y="36" font-size="8.2" fill="#334155">CNPJ: ${d.empresaCnpj || ''}</text>
                    <text x="160" y="51" font-size="8" fill="#334155">${d.empresaEndereco || ''}</text>
                    <text x="160" y="68" font-size="8.5" font-weight="bold" fill="#1e3a8a">PROJETO: MICROGERAÇÃO DISTRIBUÍDA FOTOVOLTAICA (${calcPot.totalKwStr} kW)</text>

                    <rect x="0" y="82" width="390" height="55" fill="#fff" stroke="#000" stroke-width="1" />
                    <text x="8" y="96" font-size="7" font-weight="bold" fill="#64748b">CLIENTE / TITULAR DA UC:</text>
                    <text x="8" y="109" font-size="9" font-weight="bold" fill="#000">${d.clienteNome || ''}</text>
                    <text x="8" y="123" font-size="7.5" fill="#334155">${enderecoCompleto}</text>
                    <text x="8" y="133" font-size="7.5" fill="#334155">UC: ${d.uc || '---'} | CPF/CNPJ: ${d.clienteCpf || '---'}</text>

                    <rect x="390" y="82" width="190" height="55" fill="#f8fafc" stroke="#000" stroke-width="1" />
                    <text x="398" y="96" font-size="7" font-weight="bold" fill="#64748b">CONTEÚDO:</text>
                    <text x="398" y="111" font-size="9.5" font-weight="bold" fill="#0f172a">PLANTA DE SITUAÇÃO</text>
                    <text x="398" y="126" font-size="7.5" fill="#475569">FORMATO: A2 (594x420mm)</text>

                    <rect x="0" y="137" width="310" height="55" fill="#fff" stroke="#000" stroke-width="1" />
                    <text x="8" y="151" font-size="7" font-weight="bold" fill="#64748b">RESPONSÁVEL TÉCNICO:</text>
                    <text x="8" y="165" font-size="9" font-weight="bold" fill="#000">${d.tecnicoNome || ''}</text>
                    <text x="8" y="180" font-size="8" fill="#334155">CFT/CRT: ${d.tecnicoRegistro || ''} | CPF: ${d.tecnicoCpf || ''}</text>

                    <rect x="310" y="137" width="90" height="55" fill="#fff" stroke="#000" stroke-width="1" />
                    <text x="355" y="154" font-size="7" font-weight="bold" fill="#64748b" text-anchor="middle">ESCALA</text>
                    <text x="355" y="174" font-size="10" font-weight="bold" fill="#000" text-anchor="middle">S/E</text>

                    <rect x="400" y="137" width="100" height="55" fill="#fff" stroke="#000" stroke-width="1" />
                    <text x="450" y="154" font-size="7" font-weight="bold" fill="#64748b" text-anchor="middle">DATA</text>
                    <text x="450" y="174" font-size="9.5" font-weight="bold" fill="#000" text-anchor="middle">${dataBR}</text>

                    <rect x="500" y="137" width="80" height="55" fill="#fff" stroke="#000" stroke-width="1" />
                    <text x="540" y="154" font-size="7" font-weight="bold" fill="#64748b" text-anchor="middle">FOLHA</text>
                    <text x="540" y="174" font-size="10.5" font-weight="bold" fill="#000" text-anchor="middle">01/01</text>
                </g>
            </svg>
        </div>
    `;
}

/**
 * Retorna apenas o desenho vetorial da Planta de Situação embutido em um <svg> nested
 * para uso dentro da Prancha 02/06 do Diagrama Unifilar.
 */
function gerarPlantaSituacaoEmbutidaSVG(data, x, y, width, height) {
    const fullHtml = gerarPlantaSituacaoA2(data);
    const match = fullHtml.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
    if (!match) return '';
    // Renomeia o id do pattern para evitar colisão de IDs no mesmo documento
    const inner = match[1]
        .replace(/id="hatchRoof"/g, 'id="hatchRoofP2"')
        .replace(/url\(#hatchRoof\)/g, 'url(#hatchRoofP2)');

    return `
        <svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="50 66 746 544" preserveAspectRatio="xMidYMid meet" overflow="hidden">
            ${inner}
        </svg>
    `;
}
