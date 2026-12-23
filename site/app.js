(() => {
'use strict';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const fmt = {
  pct: (v, d = 1) => (v == null ? '—' : (v * 100).toFixed(d).replace('.', ',') + '%'),
  eur: (v) => (v == null ? '—' : Math.round(v).toLocaleString('pt-PT') + ' €'),
  eur2: (v) => (v == null ? '—' : v.toFixed(2).replace('.', ',') + ' €'),
  n: (v, d = 0) => (v == null ? '—' : v.toFixed(d).replace('.', ',')),
  spct: (v, d = 1) => (v == null ? '—' : (v >= 0 ? '+' : '−') + (Math.abs(v) * 100).toFixed(d).replace('.', ',') + '%'),
};
const qpt = (p) => String(p ?? '').replace('Q', 'T');
const BAND_LABEL = { green: 'Baixo', amber: 'Moderado', red: 'Elevado' };
const pill = (band, txt) => `<span class="pill ${band || 'none'}">${esc(txt ?? BAND_LABEL[band] ?? 'n/d')}</span>`;

// ---------- glossário (popover ⓘ)
const GLOSS = {
  nat_score: ['Score macro (0–100)', 'Resume 4 sinais nacionais, cada um comparado com a própria história. Mais alto = mais sinais típicos de sobreaquecimento. Não prevê quando, nem se, haverá correção. Ver o separador "Método" para saber como este score se saiu no passado, em vários países.'],
  hpi_yoy: ['Crescimento anual do HPI', 'Variação do Índice de Preços da Habitação face ao mesmo trimestre do ano anterior (nominal). A pontuação compara este ritmo com o histórico da série: quanto mais raro, mais alto o score.'],
  hpi_trend_dev: ['Desvio face à tendência', 'Quantos desvios-padrão o índice está acima (+) ou abaixo (−) da sua tendência de longo prazo. Perto de 0 = em linha; 1,8 = bastante acima do que a tendência sugeria.'],
  euribor_change_12m: ['Variação da Euribor 12M', 'Quanto a Euribor 12M subiu (+) ou desceu (−), em pontos percentuais, nos últimos 12 meses. Subidas encarecem o crédito indexado e tendem a arrefecer a procura.'],
  credit_gap: ['Desvio crédito/PIB (BIS)', 'Crédito ao setor privado em % do PIB menos a sua tendência de longo prazo. Acima de +10 p.p. é alerta de crise bancária; muito negativo = desalavancagem (o crédito não está a alimentar os preços). O filtro de tendência exagera os valores negativos depois de longas desalavancagens.'],
  hpi: ['HPI (2015 = 100)', 'Índice de preços da habitação, base 2015 = 100 (150 = 50% acima de 2015). Nominal: valores correntes. Real: descontado o IHPC (inflação), termina no último trimestre com IHPC publicado.'],
  euribor: ['Euribor', 'Taxa interbancária do euro a 3, 6 ou 12 meses (BCE). Grande parte do crédito à habitação em Portugal é indexada a ela. Só a variação da 12M entra no score.'],
  price: ['Preço mediano', 'Mediana dos preços de venda dos últimos 12 meses, em €/m² (INE): metade das vendas acima, metade abaixo. Abaixo de cada valor mostra-se a mediana dos concelhos.'],
  g1y: ['Variação a 12 meses', 'Variação nominal do preço mediano face ao mesmo trimestre do ano anterior (não desconta a inflação).'],
  g3y: ['Variação a 3 anos', 'Variação nominal do preço mediano face a 3 anos antes (não desconta a inflação).'],
  rent: ['Renda de novos contratos', 'Mediana (2.º quartil) das rendas de contratos novos, em €/m² por mês (INE, anual). Contratos antigos costumam ter rendas mais baixas. Sem valor = INE não publica (poucos contratos).'],
  yield: ['Rendibilidade bruta', 'Renda anual ÷ preço. É "bruta": sem IMI, condomínio, vazio ou obras. Mais baixa = preço mais alto face ao que o imóvel rende.'],
  p2r: ['Preço/renda (anos)', 'Anos de renda bruta necessários para "pagar" o imóvel (preço ÷ renda anual). Regra de bolso: acima de ~20–25 anos é caro face às rendas.'],
  p2i: ['Preço/rendimento (meses)', 'Meses de ganho médio mensal (por trabalhador, INE/MTSSS) necessários para pagar 1 m². É um indicador simplificado — não é o clássico "anos de salário para comprar casa", que precisaria do preço total do imóvel e do rendimento do agregado familiar, não do ganho médio individual por m². Quanto mais alto, mais esticado o preço face aos salários locais. É sobre COMPRA, não arrendamento.'],
  r2i: ['Renda/rendimento', 'Fração do ganho médio mensal (por trabalhador) necessária para arrendar 1 m². Ao contrário do "Preço/rendimento" (que é sobre comprar), este é sobre ARRENDAR — quanto mais alto, mais pesa a renda no salário local. Só aparece quando o concelho tem renda e rendimento publicados.'],
  outlook: ['Perspetivas', 'Previsões e padrões calculados a partir dos mesmos dados oficiais (INE, BCE, Eurostat). Cada previsão foi testada no passado recente sem ver o futuro (backtest) e comparada com regras ingénuas — os resultados, bons ou maus, estão aqui. Nada disto altera os scores do painel, nem é aconselhamento financeiro.'],
  nowcast: ['Estimativa para hoje', 'O INE publica o preço de venda com meses de atraso. A avaliação bancária (também do INE) sai mais cedo: o modelo usa-a para estimar onde está o preço agora, antes de ser publicado.'],
  fc12: ['Previsão a 12 meses', 'Preço mediano de venda previsto daqui a um ano, com um intervalo onde o valor real caiu cerca de 80% das vezes no backtest. O intervalo é o mais importante: o valor central é só o mais provável.'],
  fc_chart: ['Leque da previsão', 'Linha cheia: preço publicado pelo INE. Tracejado: estimativa para os trimestres ainda não publicados e previsão. Faixa escura: 50% de probabilidade; faixa clara: 80%. Quanto mais longe, mais larga, porque a incerteza cresce.'],
  rent_fc: ['Renda prevista', 'Renda mediana de novos contratos (€/m²) prevista para o próximo ano, com intervalo de 80%. Confiança mais baixa do que a do preço: só há 6 anos de dados por concelho.'],
  fv: ['Valor justo', 'Preço que os fundamentos observáveis explicam: rendimento, densidade, envelhecimento, migração, litoral, distância a Lisboa/Porto e região. Acima = mais caro do que concelhos parecidos. Pode ser sobrevalorização OU algo que o modelo não vê (praia, turismo, universidade, qualidade das casas).'],
  typology: ['Tipologia de mercado', 'Grupo de concelhos com trajetórias parecidas, encontrado automaticamente (k-means) a partir do nível do preço e do ritmo de subida antes e depois de o BCE começar a subir juros (2022T2).'],
  regimes: ['Regimes do mercado', 'O índice de preços nacional (HPI) dividido em fases com ritmo constante. Os pontos de quebra são escolhidos pelos dados (regressão por troços, critério BIC), não à mão.'],
  ripple: ['Distância a Lisboa e Porto', 'Testa se as subidas se propagam das metrópoles para fora: compara o ritmo de subida por distância e procura o desfasamento (em meses) que melhor liga cada concelho à metrópole mais próxima.'],
  rates: ['Cenários de juros', 'Prestação e capacidade de endividamento são aritmética pura (crédito a 30 anos, Euribor + 1 p.p.). O efeito nos preços só é mostrado se a relação histórica for estatisticamente clara.'],
  new_old: ['Casas novas vs existentes', 'Preço mediano de venda (INE, 12 meses) de alojamentos novos e de existentes (usados). O prémio é quanto mais caras são as novas. Muitos concelhos não têm vendas de casas novas suficientes para o INE publicar.'],
  val_type: ['Apartamentos vs moradias', 'Avaliação bancária mediana (€/m², média dos últimos 3 meses) por tipo de casa, e previsão a 12 meses feita com o mesmo método das vendas, mas com 15 anos de histórico (desde 2011). A avaliação bancária não é o preço de transação: só cobre casas com crédito.'],
  rent_q: ['Quartis da renda', '1.º quartil: 25% dos novos contratos têm renda abaixo deste valor — a renda "barata" do concelho. 3.º quartil: 25% acima. Quanto maior a distância entre os dois, mais variado é o mercado de arrendamento.'],
  rent_contracts: ['Novos contratos de arrendamento', 'Número de novos contratos de arrendamento registados no ano (INE). Mede o tamanho do mercado de arrendamento: poucos contratos = renda mediana menos fiável.'],
  tourism: ['Pressão turística', 'Dormidas em alojamento turístico por habitante, no ano (INE). Mede o peso do turismo no concelho — uma das razões para preços acima do que os rendimentos locais explicam. Entra no modelo de valor justo.'],
  credit_pc: ['Crédito à habitação por habitante', 'Stock de crédito à habitação a dividir pela população (INE, anual). Mostra o endividamento das famílias para comprar casa; acompanha naturalmente os preços, por isso não entra no valor justo.'],
  foreign: ['Compradores estrangeiros', 'Preço mediano (€/m², 12 meses) pago por compradores com domicílio fiscal no estrangeiro, comparado com o dos compradores com domicílio em Portugal (INE). Um prémio alto indica procura externa a puxar pelos preços — muitas vezes em casas diferentes (localização, tamanho). O INE só publica onde há vendas suficientes a estrangeiros.'],
  companies: ['Famílias vs empresas', 'Preço mediano (€/m², 12 meses) pago por famílias e por empresas e outras entidades (bancos, fundos, Estado…) — o INE chama-lhes "restantes setores institucionais". Empresas a pagar mais costuma indicar compras para investimento, reabilitação ou alojamento local, muitas vezes em casas diferentes das que as famílias compram. O INE só publica onde há vendas suficientes.'],
  tipologia: ['Preço por tipologia', 'Preço mediano de venda por m² (INE, 12 meses) por número de quartos. Casas pequenas costumam custar mais por m².'],
  val_count: ['Volume de avaliações bancárias', 'Número de avaliações bancárias nos últimos 3 meses (INE): mede quantas compras com crédito estão a acontecer. O volume costuma cair antes dos preços — uma queda forte e generalizada é um sinal clássico de arrefecimento.'],
  parishes: ['Freguesias', 'Preço mediano de venda por freguesia (INE, últimos 12 meses), comparado com a mediana do concelho e com a mediana das freguesias vizinhas que têm dados. O INE só publica cerca de 400 das ~3000 freguesias (onde há vendas suficientes), quase todas urbanas. Com poucas vendas, a mediana depende muito do tipo de casas vendidas nesse período.'],
  real: ['Descontada a inflação', 'Variação do preço já sem o efeito da subida geral de preços (inflação, IHPC do Eurostat). +12% real = o preço subiu 12% mais do que o custo de vida. O IHPC sai depois do preço da habitação: usa-se o último trimestre publicado.'],
  changes: ['O que mudou', 'Compara o trimestre mais recente publicado pelo INE com o anterior: variação do preço e do score de cada concelho, e quem mudou de faixa de risco. O score do trimestre anterior é recalculado com o mesmo método. As listas de maiores movimentos só incluem concelhos com mercado suficiente (pelo menos 20 avaliações bancárias em 3 meses), porque em concelhos pequenos o preço salta com poucas vendas.'],
  tracking: ['Previsões anteriores vs realidade', 'Cada build guarda as previsões que publicou. Quando o INE publica o valor real de um trimestre (ou ano, nas rendas) previsto, o erro é medido aqui — com os dados tal como saíram, sem revisões nem o benefício da retrospetiva. É a avaliação mais honesta, mas precisa de tempo: a 12 meses, os primeiros resultados só aparecem um ano depois do arranque do arquivo.'],
  ol_backtest: ['Como se saiu no passado', 'Para cada trimestre desde 2021, o modelo foi treinado só com o que se sabia nessa data e previu os trimestres seguintes. Erro médio em pontos percentuais (p.p.) de variação do preço, comparado com «fica igual» e «continua o ritmo do último ano». Cobertura: % das vezes em que o valor real caiu dentro do intervalo de 80%.'],
  effort: ['Esforço de compra', 'Prestação mensal do crédito para comprar uma casa ao preço mediano do concelho (área, entrada, prazo e taxa escolhidos no separador "Comprar casa"), a dividir pelo rendimento mensal escolhido: a mediana do rendimento declarado no IRS, após imposto, de quem VIVE no concelho (quando publicada), ou o salário médio bruto de quem TRABALHA no concelho. É o rendimento de uma pessoa: com dois rendimentos, escolhe "2". O Banco de Portugal limita a prestação a 50% do rendimento líquido — cerca de 45% do rendimento após IRS ou 40% do salário bruto. Os rendimentos publicados são de 1 a 2 anos antes do preço, por isso o esforço real tende a ser um pouco menor.'],
  buy_rent: ['Comprar ou arrendar', 'Compara a prestação do crédito com a renda da mesma casa (mesma área, renda mediana de novos contratos). A prestação inclui amortização, que é poupança, por isso não é um custo puro. A medida mais justa é o ponto de equilíbrio: custo anual de ser dono (juros à taxa escolhida sobre o preço todo — assume que a entrada renderia o mesmo —, mais cerca de 1,3% do preço para IMI, manutenção e seguros) menos a renda que se deixa de pagar, em % do preço. Comprar só sai mais barato do que arrendar se a casa valorizar mais do que isso por ano. Não inclui IMT, imposto do selo e escritura (pesam mais em quem fica poucos anos), nem impostos sobre mais-valias ou benefícios fiscais.'],
  val_gap: ['Avaliação bancária vs preço pago', 'Avaliação bancária média dos 12 meses que o preço de venda do INE cobre, face a esse preço. O nível da diferença é sobretudo composição: a avaliação só cobre casas compradas com crédito, e o preço mediano inclui todas as vendas. O sinal é a VARIAÇÃO num ano: se a avaliação fica para trás do preço pago, os bancos estão mais cautelosos ou há mais compras sem crédito; se a avaliação avança mais depressa, a banca acompanha (ou puxa) a subida.'],
  cycle: ['Ciclo preço–volume', 'Cruza a variação do preço a 12 meses com a variação do número de avaliações bancárias (compras com crédito) num ano. Preço a subir com menos compras é a fase típica de fim de ciclo: a procura já arrefece mas os preços, que reagem mais devagar, ainda sobem. Não diz quando, nem se, os preços vão cair. Só concelhos com pelo menos 20 avaliações em 3 meses.'],
  stress: ['Teste de juros', 'Prestação e esforço se a taxa subir os pontos escolhidos, mantendo o mesmo empréstimo. A maioria dos créditos em Portugal tem taxa variável ou mista: uma subida da Euribor passa para a prestação. O Banco de Portugal também pede aos bancos que testem a prestação com uma subida de juros antes de conceder o crédito.'],
  irs: ['Rendimento declarado (IRS)', 'Mediana do rendimento bruto declarado no IRS, depois de pago o imposto, por sujeito passivo (cada pessoa que declara; num casal com declaração conjunta contam os dois), no concelho onde a pessoa VIVE (INE, dados da Autoridade Tributária). Inclui salários, pensões e outros rendimentos; não desconta a Segurança Social. Por ser a mediana de todas as pessoas que declaram (incluindo pensionistas e quem trabalha a tempo parcial), fica bem abaixo do salário médio de quem trabalha a tempo inteiro. Valor anual; a calculadora usa ÷ 12. Sai com cerca de 2 anos de atraso.'],
  supply_new: ['Construção nova', 'Fogos licenciados (aprovados pela câmara, mensal) e concluídos (prontos, trimestral) em construções novas para habitação familiar (INE), somados por ano, e por 1000 alojamentos existentes no país. O INE só publica estas séries até às regiões (NUTS), não por concelho. Licenças são oferta futura: a conclusão chega 2 a 3 anos depois, e nem todas são construídas. Não conta as casas usadas que chegam ao mercado.'],
  census: ['Censos 2021: vagos e 2.ª habitação', 'Parte dos alojamentos familiares clássicos do concelho que estavam vagos (para venda ou arrendamento, ou por outros motivos: obras, heranças, abandono) ou eram de residência secundária (férias, fim de semana) no dia dos Censos 2021 (INE). Fotografia de 2021: o mercado mudou desde então. Muitas casas vagas não estão em condições de ser habitadas.'],
  beds: ['Alojamento turístico', 'Camas em alojamento turístico por 100 alojamentos familiares do concelho (INE): alojamento local e total (hotelaria, alojamento local e turismo rural). O alojamento local é o que mais compete com a habitação, porque usa casas. O INE só conta estabelecimentos com 10 ou mais camas, por isso o alojamento local pequeno (a maioria dos registos) fica de fora: o valor subestima o peso real. O parque habitacional usado é a estimativa mais recente do INE (2022).'],
  afford_hist: ['Esforço ao longo do tempo', 'Prestação de uma casa de 90 m² à avaliação bancária mediana do país, 90% financiada a 30 anos à taxa média dos novos créditos à habitação em cada trimestre (BCE), a dividir pelo rendimento nacional desse ano: salário médio bruto (INE) e mediana do rendimento declarado no IRS após imposto (÷ 12). Nos trimestres depois do último ano de rendimento publicado usa-se esse último ano (até 2 anos), o que exagera um pouco o esforço mais recente.'],
  score_why: ['Porque é este o score', 'O score de valorização é a média de três percentis entre concelhos: quão depressa o preço subiu em 12 meses, quão depressa subiu em 3 anos e quão baixa é a rendibilidade bruta (renda ÷ preço). Cada barra diz em que posição o concelho está nessa peça (100 = o mais esticado de todos). Sem renda publicada, a média faz-se só com as duas subidas. Concelhos com dados voláteis são puxados para o meio (50).'],
  rent_effort: ['Esforço de arrendar', 'Renda da mesma casa (renda mediana de novos contratos × área escolhida) a dividir pelo rendimento mensal escolhido na calculadora. É o par do esforço de compra para quem arrenda. Como referência, o Eurostat considera sobrecarga gastar mais de 40% do rendimento disponível com a casa.'],
  fc_vs_be: ['Previsão vs ponto de equilíbrio', 'Compara a variação do preço prevista pelo modelo para os próximos 12 meses (e o intervalo onde o valor real caiu 80% das vezes no passado) com a valorização anual a partir da qual comprar sai mais barato do que arrendar. É só uma comparação de números: uma previsão a 12 meses não diz nada sobre os anos seguintes, o modelo erra, e não é aconselhamento financeiro.'],
  europe: ['Portugal face à Europa', 'Índice de preços da habitação de cada país da UE (Eurostat, 2015 = 100) dividido pelo índice de preços no consumidor desse país (IHPC): a subida dos preços das casas acima da inflação. Compara ritmos de subida, não níveis de preço (um m² em Lisboa e em Paris não é comparável por este índice). Cada país publica com atrasos diferentes: usa-se o último trimestre com dados em pelo menos 2/3 dos países.'],
  bdp: ['Regra do Banco de Portugal', 'Para contratos avaliados desde 1 de agosto de 2026, o Banco de Portugal recomenda que a prestação, calculada com a taxa de juro 1,5 p.p. acima, não passe de 45% do rendimento líquido (antes 50%; cada banco pode exceder em até 10% do crédito de cada semestre); que o crédito não passe de 90% do valor da casa na habitação própria e permanente (80% nas outras finalidades); e que o prazo não passe de 40 anos até aos 35 anos de idade (35 anos acima disso). O painel usa salários brutos ou rendimentos após IRS, por isso os 45% do líquido são aproximados (~36% do salário bruto, ~40% do rendimento após IRS).'],
  imt: ['IMT e Imposto do Selo', 'Impostos na compra, tabelas de 2026 (continente): IMT por escalões, mais baixo na habitação própria e permanente; Imposto do Selo de 0,8% sobre o preço e de 0,6% sobre o crédito (prazo de 5 anos ou mais). Jovens até 35 anos, na 1.ª habitação própria e permanente e não dependentes no IRS, estão isentos de IMT e do Imposto do Selo da compra até 330 539 € e pagam só sobre o excesso até 660 982 € (o do crédito paga-se sempre). Contas sobre o preço; o IMT incide sobre o maior entre o preço e o VPT.'],
  imi: ['Taxa de IMI', 'Taxa do imposto municipal sobre imóveis fixada pelo concelho para os prédios urbanos (entre 0,3% e 0,45%), publicada pelas Finanças por ano. Aplica-se ao valor patrimonial tributário (VPT, na caderneta predial), não ao preço de mercado: IMI = VPT × taxa. Com dependentes, alguns concelhos dão uma dedução fixa (IMI familiar). Há concelhos com taxas diferentes em algumas freguesias.'],
  rentfit: ['Onde a renda cabe', 'Renda mediana dos novos contratos de arrendamento de cada concelho (INE, por m²) × a área que indicas, a dividir pelo rendimento líquido do teu agregado. Mostra onde fica dentro do limite escolhido (35% por omissão, uma referência comum, não legal) e onde só a parte mais barata do mercado cabe. Se já arrendas, mostra também o máximo que a renda pode subir no próximo ano com o coeficiente legal publicado pelo INE.'],
  guide: ['Guias', 'Cinco guias com os dados do painel e as regras de 2026: onde procurar casa, que tipo de taxa de crédito escolher, as contas de um senhorio, se uma renda pedida é razoável, e se compensa vender, arrendar ou manter uma casa. São estimativas para ajudar a decidir, não aconselhamento. Onde procurar: ordena os concelhos (e as freguesias) pelo que escolhes. Primeiro tira os que não cabem no orçamento: o custo é a mediana de venda (por tipologia, quando o INE a publica) ou da renda de novos contratos × a área. A comprar, o orçamento sai da poupança (entrada, IMT, Imposto do Selo, escritura) e do rendimento, com as regras do Banco de Portugal (LTV de 90%/80%, prestação com +1,5 p.p. até 45% do rendimento) e o esforço que escolhes. Depois, em cada critério, compara os concelhos que cabem entre si e faz a média ponderada. As medianas escondem casas muito diferentes: usa o resultado para saber onde procurar, não como avaliação.'],
  invest: ['Investir para arrendar', 'Contas de um investimento para arrendar: dinheiro à cabeça (entrada, IMT e Imposto do Selo de 2.ª habitação, escritura), prestação, rendas menos meses vazios, IMI do concelho, condomínio, seguro, manutenção e IRS sobre rendas (regras de 2026), e venda ao fim do prazo (custos, crédito em dívida e mais-valias). A TIR (taxa interna de rentabilidade) é o rendimento anual do dinheiro que puseste, contando com a venda. Preço e renda partem das medianas do concelho; a valorização e a subida da renda são pressupostos teus — a tabela de sensibilidade mostra quanto pesam.'],
  follow: ['Concelhos que segues', 'Concelhos que escolheste seguir: escreve o nome aqui ou usa o botão ☆ Seguir na ficha de um concelho (separador Mercado). A lista fica guardada só neste browser. Mostra o que mudou desde o trimestre anterior e os números principais.'],
  par_irs: ['Freguesias: rendimento e Censos', 'Por freguesia: mediana do rendimento declarado no IRS depois do imposto (por pessoa que declara, ÷ 12; o INE não publica freguesias com poucos declarantes), e a parte das casas vagas e de segunda habitação no Censos 2021. O esforço de compra por freguesia usa o preço da freguesia (só onde o INE o publica) e o rendimento do IRS de quem lá vive, com a casa e o crédito da calculadora.'],
  tourism_guests: ['Hóspedes e ocupação', 'Hóspedes em alojamento turístico nos últimos 12 meses publicados (INE, mensal; hotelaria, alojamento local com 10+ camas e turismo rural) e variação face aos 12 meses anteriores; parte dos hóspedes em alojamento local; taxa líquida de ocupação-cama no último ano (camas ocupadas ÷ camas disponíveis). Turismo a crescer depressa num concelho costuma puxar pelos preços e pelas rendas, sobretudo pelo alojamento local.'],
  effort_hist_muni: ['Esforço ao longo do tempo (concelho)', 'Para cada trimestre: prestação de 90 m² ao preço mediano de venda do concelho nesse trimestre (INE), 90% financiados a 30 anos à taxa média dos novos créditos desse trimestre (BCE), a dividir pelo rendimento do concelho desse ano (ou do último publicado, até 2 anos antes): mediana do IRS após imposto de quem lá vive (÷ 12) e salário médio bruto de quem lá trabalha. A casa e o crédito são fixos (não seguem a calculadora) para a série ser comparável no tempo.'],
  rent_parish: ['Rendas por freguesia', 'Renda mediana de novos contratos por freguesia (INE, anual) e a variação face a 1 e 3 anos antes. Só freguesias onde o INE publica a renda; nas listas, só as com pelo menos 50 novos contratos no ano, porque com poucos contratos a mediana salta muito.'],
  sources: ['Estado das fontes', 'Cada build tenta descarregar todos os indicadores. Se o INE não responder (acontece com os servidores do GitHub), usa os dados do último build que chegou ao INE e volta a tentar automaticamente mais tarde no mesmo dia. Indicadores opcionais com erro ficam simplesmente de fora do painel.'],
  credit: ['Crédito à habitação novo', 'Montante de novos empréstimos à habitação concedidos pelos bancos em Portugal (BCE, estatísticas de taxas de juro MIR), somado nos últimos 12 meses. "Novas operações" inclui renegociações de créditos antigos; "crédito novo puro" exclui-as. Mede quanto dinheiro novo entra no mercado: costuma mudar antes dos preços. Valores nominais.'],
  costs: ['Custo de construção', 'Índice de custo de construção de habitação nova do INE (materiais e mão de obra, mensal, nacional, 2021 = 100), comparado com o preço mediano de venda das casas novas e usadas (INE, 12 meses, nacional). Se os preços sobem muito mais do que o custo de construir, a subida vem sobretudo da procura e do preço do terreno, não do custo da obra. O índice não inclui terreno, licenças, impostos nem margem do promotor.'],
  signals: ['Que sinais ajudam a prever', 'Cada sinal é acrescentado à previsão do preço de venda e testado no passado sem ver o futuro, contra a mesma previsão sem ele. Só entra se reduzir o erro a 12 meses em pelo menos 1% sem piorar o trimestre seguinte em mais de 1% — regra fixada antes de ver os resultados. O teste é refeito em cada atualização. O teste exploratório usa a avaliação bancária de apartamentos e moradias (15 anos de histórico) e não decide nada: serve para ver se a conclusão se mantém.'],
  tenants: ['Quem consegue pagar a renda', 'Compara a renda com rendimentos locais: a mediana do IRS após imposto de quem vive na freguesia e no concelho (por pessoa que declara), o salário médio bruto de quem trabalha no concelho, e casais com dois desses rendimentos. A referência habitual é a renda não passar de cerca de um terço do rendimento (35%). Estima ainda que parte dos agregados fiscais do concelho declarou rendimento bruto suficiente, a partir dos escalões de rendimento do INE (interpolação dentro de cada escalão; o escalão de topo, 32 500 € ou mais, é aberto, por isso acima disso só se sabe o máximo).'],
  imovel: ['O meu imóvel', 'Aplica ao preço que indicaste índices oficiais do mercado local: avaliação bancária do concelho por tipo de casa (INE, desde 2011), preço mediano de venda do concelho e da freguesia (INE, desde 2019) e o índice nacional de preços da habitação. Compara o €/m² pago com as medianas da altura, estima a renda de mercado a partir das rendas de novos contratos e calcula prestação, esforço e rendibilidade com os pressupostos que escolheres. É estatística sobre medianas, não uma avaliação do teu imóvel.'],
  migration: ['Saldo migratório', 'Diferença entre quem chegou e quem saiu do concelho num ano (INE). Positivo = mais gente a chegar do que a sair. Só contexto demográfico — não entra em nenhum score.'],
  score_valuation: ['Score de valorização', 'Percentil entre concelhos: mistura crescimento do preço a 12 meses e a 3 anos com rendibilidade baixa. 0 = menos esticado, 100 = mais. É relativo, não uma probabilidade de bolha.'],
  score_overall: ['Score global', 'Igual ao de valorização enquanto não houver dados de oferta (licenças, conclusões). Concelhos voláteis (⚠) são atenuados para o meio (50).'],
  band: ['Faixa de risco', 'Baixo: abaixo de 40 · Moderado: 40 a 69 · Elevado: 70 ou mais. Posição relativa entre concelhos, não uma previsão.'],
  volatile: ['Dados voláteis', 'Poucas transações: o preço salta de trimestre para trimestre, por isso o score foi atenuado para o meio (50).'],
  compare: ['Comparação', 'Gráfico: cada linha é o preço (ou renda) do concelho a dividir pelo valor no primeiro período em que todos têm dados, ×100. 120 = +20% desde a base. Mostra ritmo relativo, não o nível. Concelhos com séries curtas encurtam o período comparado. Tabela abaixo: valores atuais de todos os indicadores, lado a lado, sem normalização.'],
  ranking: ['Ranking', 'Clica no cabeçalho para ordenar e num concelho para ver o detalhe. Score alto = mais esticado face aos outros concelhos, não previsão de queda.'],
  backtest_intro: ['Backtest do score nacional', 'Testa se o score nacional, calculado à data (sem ver dados futuros), teria sinalizado antes de quedas grandes do preço real da habitação — em vários países da UE, não só Portugal, que sozinho só tem um episódio de queda (2008–2013). Ver a lista de limites abaixo: a amostra é pequena e os episódios não são independentes (crise financeira global de 2008).'],
  backtest_chart: ['Score vs. HPI real', 'O score nacional (linha esquerda, 0–100) tal como teria sido calculado nesse trimestre, sem ver dados futuros, contra o índice de preços real do país (linha direita, 2015 = 100). A linha pontilhada nos 70 é o limiar de alerta usado no painel.'],
  backtest_metrics: ['Métricas do backtest', 'Spearman: correlação entre o score e a variação real do preço nos trimestres seguintes (negativa = score alto antecipa queda, o que é desejável). AUC: capacidade de distinguir trimestres que antecedem uma queda real ≥10% nos 3 anos seguintes — 1 é perfeito, 0,5 é aleatório, 0 é sempre errado na direção oposta. Acerto/Falso alarme: com o limiar do painel (normalmente 70), por trimestre avaliado, comparado com duas regras simples (só o crescimento do HPI; só o desvio crédito/PIB).'],
};
const info = (k) => (GLOSS[k] ? `<button type="button" class="info" data-k="${k}" aria-label="O que é: ${esc(GLOSS[k][0])}">ⓘ</button>` : '');
let tipBtn = null;
function hideTip() { const t = document.getElementById('tip'); if (t) t.hidden = true; tipBtn = null; }
function showTip(btn) {
  const g = GLOSS[btn.dataset.k], t = document.getElementById('tip'); if (!g || !t) return;
  t.innerHTML = `<b>${esc(g[0])}</b>${esc(g[1])}`;
  t.hidden = false;
  const r = btn.getBoundingClientRect(), w = Math.min(320, innerWidth - 24);
  t.style.width = w + 'px';
  t.style.left = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 12)) + scrollX + 'px';
  t.style.top = r.bottom + 8 + scrollY + 'px';
  tipBtn = btn;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('.info');
  if (b) { e.preventDefault(); tipBtn === b ? hideTip() : showTip(b); }
  else if (!e.target.closest('#tip')) hideTip();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTip(); });

let MUNIS = [], BY = {}, NAT = null, META = null, GEO = null, MAP = null, BT = null, OL = null, CH = null;
let sortKey = 'score_overall', sortDir = -1, selected = null;
const compare = [];
const charts = {};

async function j(path) {
  const r = await fetch(path, { cache: 'no-cache' });
  if (!r.ok) throw new Error(path + ' ' + r.status);
  return r.json();
}

// ---------- paleta / escalas
const PAL = ['#2e9e6b', '#8bc16a', '#e0c34b', '#e08a3b', '#d1493f'];
const SEQ = ['#d7ecf3', '#9fd0e0', '#5bb3d0', '#2b86a8', '#155a78'];
const DIV_PAL = ['#256abf', '#86b6ef', '#e2e2df', '#f4a07c', '#c9531f'];
const METRICS = {
  score: { prop: 'score', pal: PAL, fixed: [0, 100], f: (v) => fmt.n(v), label: 'Score',
    help: 'Quão "esticado" está cada concelho face aos outros: preço a subir depressa e rendibilidade baixa = mais vermelho. Verde < 40 (baixo), amarelo/laranja 40–69 (moderado), vermelho ≥ 70 (elevado). É relativo, não uma probabilidade de bolha. Cinzento = sem dados.' },
  price: { prop: 'price', pal: SEQ, f: fmt.eur, label: '€/m²',
    help: 'Preço mediano de venda (INE, últimos 12 meses). Mais escuro = mais caro. A escala vai do 5.º ao 95.º percentil para os extremos não achatarem o resto do mapa.' },
  ny: { prop: 'ny', pal: SEQ, f: (v) => fmt.pct(v, 2), label: 'Rendibilidade líquida',
    help: 'Renda de um ano depois de 1 mês vazio, IMI do concelho, condomínio, seguro, manutenção e IRS sobre rendas (regras de 2026), a dividir pelo preço mais IMT, Imposto do Selo e escritura — para 90 m² ao preço e à renda medianos, comprado sem crédito. Mais escuro = rende mais. Contas completas no separador Investir.' },
  yield: { prop: 'yield', pal: SEQ, f: (v) => fmt.pct(v, 2), label: 'Rendibilidade bruta',
    help: 'Renda anual ÷ preço, antes de custos. Mais escuro = a renda paga mais do preço; claro = preço alto face à renda. Cinzento = INE não publica renda para o concelho.' },
  tr5: { prop: 'tr5', pal: SEQ, f: (v) => fmt.spct(v, 1), label: 'Retorno total real, 5 anos (%/ano)',
    help: 'O que uma casa mediana rendeu por ano nos últimos 5 anos, descontada a inflação: valorização real do preço + renda líquida de custos (antes de IRS). Mais escuro = rendeu mais. Medianas do concelho e rendas de contratos novos: é uma aproximação, e o passado não garante o futuro.' },
  g1yr: { prop: 'g1yr', pal: ['#256abf', '#86b6ef', '#e2e2df', '#f4a07c', '#c9531f'], diverge: true, f: (v) => fmt.spct(v), label: 'Var. 12m real',
    help: 'Variação do preço num ano já descontada a inflação. Laranja = subiu mais do que o custo de vida; azul = ficou para trás (desceu em termos reais).' },
  g1y: { prop: 'g1y', pal: SEQ, f: (v) => fmt.pct(v), label: 'Var. 12m',
    help: 'Variação nominal do preço face ao mesmo trimestre do ano anterior (não desconta a inflação). Mais escuro = subiu mais.' },
  fc: { prop: 'fc', pal: SEQ, f: (v) => fmt.spct(v), label: 'Previsão 12 meses',
    help: 'Variação prevista do preço mediano de venda nos próximos 12 meses (valor central; cada concelho tem um intervalo no detalhe). Ver o separador "Perspetivas" para saber como a previsão se saiu no passado. Cinzento = sem previsão.' },
  fv: { prop: 'fv', pal: ['#256abf', '#86b6ef', '#e2e2df', '#f4a07c', '#c9531f'], diverge: true, f: (v) => fmt.spct(v, 0), label: 'Face ao valor justo',
    help: 'Laranja = preço acima do que rendimento, demografia, litoral, distância e região explicam; azul = abaixo; cinzento claro = em linha. Não é prova de bolha: pode ser praia, turismo ou qualidade das casas, que o modelo não vê. Cinzento escuro = sem dados.' },
};
METRICS.fp = { prop: 'fp', pal: ['#256abf', '#86b6ef', '#e2e2df', '#f4a07c', '#c9531f'], diverge: true, f: (v) => fmt.spct(v, 0), label: 'Prémio de estrangeiros',
  help: 'Quanto mais (laranja) ou menos (azul) pagam por m² os compradores com domicílio no estrangeiro face aos residentes em Portugal. Cinzento = INE não publica (poucas vendas a estrangeiros).' };
METRICS.ef = { prop: 'ef', pal: PAL, fixed: [0.1, 0.7], f: (v) => fmt.pct(v, 0), label: 'Esforço de compra',
  help: 'Prestação do crédito ÷ rendimento mensal do concelho, para a casa, o crédito e o rendimento escolhidos em "Comprar casa". Verde = prestação leve; amarelo ≈ 40%, perto do limite do Banco de Portugal; laranja e vermelho = acima de 55%. Cinzento = sem rendimento ou preço publicado.' };
METRICS.br = { prop: 'br', pal: DIV_PAL, diverge: true, f: (v) => fmt.spct(v, 0), label: 'Prestação face à renda',
  help: 'Prestação do crédito face à renda da mesma casa (renda mediana de novos contratos). Azul = a prestação é mais baixa do que a renda; laranja = mais alta. A prestação inclui amortização (poupança): ver o ponto de equilíbrio em "Comprar casa". Cinzento = sem renda publicada.' };
METRICS.rf = { prop: 'rf', pal: PAL, fixed: [0.1, 0.7], f: (v) => fmt.pct(v, 0), label: 'Esforço de arrendar',
  help: 'Renda da mesma casa (novos contratos) ÷ rendimento mensal, com a área e o rendimento escolhidos em "Comprar casa". Verde = renda leve; amarelo ≈ 40%; laranja e vermelho = acima de 55%. Cinzento = sem renda ou rendimento publicado.' };
METRICS.ru = { prop: 'ru', pal: PAL, fixed: [0.1, 0.7], f: (v) => fmt.pct(v, 0), label: 'Renda face ao teu rendimento',
  help: 'Renda mediana dos novos contratos para a área escolhida em "Arrendar" ÷ o rendimento líquido que lá indicaste. Verde = cabe com folga; amarelo ≈ 35–40%; vermelho = acima de 55%. Cinzento = sem renda publicada (ou sem rendimento indicado).' };
METRICS.tg = { prop: 'tg', pal: DIV_PAL, diverge: true, f: (v) => fmt.spct(v, 0), label: 'Hóspedes: variação num ano',
  help: 'Variação do número de hóspedes em alojamento turístico nos últimos 12 meses face aos 12 anteriores (INE). Laranja = turismo a crescer; azul = a cair. Cinzento = sem dados (poucos estabelecimentos).' };
METRICS.al = { prop: 'al', pal: SEQ, f: (v) => fmt.n(v, 1), label: 'Camas de alojamento local por 100 alojamentos',
  help: 'Camas em alojamento local (estabelecimentos com 10+ camas, INE) por 100 alojamentos familiares. Mais escuro = mais casas a servir turistas. Não inclui o alojamento local pequeno, que é a maioria: o peso real é maior. Cinzento = sem alojamento local publicado.' };
METRICS.vac = { prop: 'vac', pal: SEQ, f: (v) => fmt.pct(v, 0), label: 'Alojamentos vagos (Censos 2021)',
  help: 'Parte dos alojamentos vagos no Censos 2021 (para venda ou arrendamento, ou por outros motivos). Mais escuro = mais casas vazias. Muitas precisam de obras; é uma fotografia de 2021.' };
METRICS.sec = { prop: 'sec', pal: SEQ, f: (v) => fmt.pct(v, 0), label: 'Residência secundária (Censos 2021)',
  help: 'Parte dos alojamentos de residência secundária (férias, fim de semana) no Censos 2021. Mais escuro = mais casas que não servem quem vive no concelho.' };
const METRIC_VAL = { score: (x) => x.score_overall, price: (x) => x.price, yield: (x) => x.gross_yield, ny: (x) => x.inv_ny, g1y: (x) => x.price_growth_1y, g1yr: (x) => x.price_growth_1y_real,
  fc: (x) => x.fc_growth_12m, fv: (x) => x.fv_gap, fp: (x) => x.foreign_premium, ef: (x) => x.aff_effort, br: (x) => x.aff_pay_vs_rent, rf: (x) => x.aff_rent_effort, ru: (x) => x.rent_user, tg: (x) => x.guests_growth_1y,
  al: (x) => x.al_beds_per_100, vac: (x) => x.vacant_share, sec: (x) => x.secondary_share, tr5: (x) => x.tr5_real };
const DIV = ['#256abf', '#86b6ef', '#e2e2df', '#f4a07c', '#c9531f'];
const PMETRICS = {
  f_rel_nb: { prop: 'rel_nb', src: 'par', pal: DIV, diverge: true, f: (v) => fmt.spct(v, 0), label: 'Face às freguesias vizinhas',
    help: 'Azul = mais barata do que a mediana das freguesias vizinhas com dados; laranja = mais cara. Cinzento = INE não publica a freguesia ou sem vizinhas suficientes com dados. As medianas de freguesia assentam em poucas vendas: confirma a tendência no detalhe do concelho.' },
  f_rel_muni: { prop: 'rel_muni', src: 'par', pal: DIV, diverge: true, f: (v) => fmt.spct(v, 0), label: 'Face ao concelho',
    help: 'Preço mediano da freguesia face à mediana do concelho. Azul = mais barata do que o concelho; laranja = mais cara.' },
  f_price: { prop: 'price', src: 'par', pal: SEQ, f: fmt.eur, label: '€/m² (freguesia)',
    help: 'Preço mediano de venda da freguesia (INE, últimos 12 meses). O INE só publica cerca de 400 freguesias, quase todas urbanas.' },
  f_irs: { prop: 'irs_m', src: 'par', pal: SEQ, f: fmt.eur, label: 'Rendimento IRS €/mês (freguesia)',
    help: 'Mediana do rendimento declarado no IRS depois do imposto, por pessoa que declara, ÷ 12 (INE). Mais escuro = rendimento mais alto. Cinzento = o INE não publica (freguesias com poucos declarantes).' },
  f_ef: { prop: 'ef', src: 'par', pal: PAL, fixed: [0.1, 0.7], f: (v) => fmt.pct(v, 0), label: 'Esforço de compra (freguesia)',
    help: 'Prestação de uma casa ao preço da freguesia (casa e crédito da calculadora "Comprar casa") ÷ rendimento do IRS de quem lá vive. Só onde o INE publica preço E rendimento da freguesia. Verde = leve; amarelo ≈ 40%; vermelho = acima de 55%.' },
  f_vac: { prop: 'vac', src: 'par', pal: SEQ, f: (v) => fmt.pct(v, 0), label: 'Vagos (Censos 2021)',
    help: 'Parte dos alojamentos vagos na freguesia no Censos 2021 (para venda, arrendamento ou outros motivos). Muitos precisam de obras.' },
  f_sec: { prop: 'sec', src: 'par', pal: SEQ, f: (v) => fmt.pct(v, 0), label: '2.ª habitação (Censos 2021)',
    help: 'Parte dos alojamentos de residência secundária na freguesia no Censos 2021.' },
  f_al: { prop: 'al100', src: 'par', pal: SEQ, f: (v) => fmt.n(v, 1), label: 'Alojamento local por 100 casas (freguesia)',
    help: 'Registos de alojamento local no RNAL (Turismo de Portugal, continente) por 100 alojamentos do Censos 2021, ligados à freguesia pelas coordenadas. Registado não quer dizer ativo: o registo inclui estabelecimentos parados que não foram cancelados. Mais escuro = mais AL face às casas que existem.' },
  f_sch: { prop: 'sch1k', src: 'par', pal: SEQ, f: (v) => fmt.n(v, 1), label: 'Escolas por 1000 casas (freguesia)',
    help: 'Escolas no OpenStreetMap (© contribuidores do OpenStreetMap) por 1000 alojamentos do Censos 2021. O mapa é feito por voluntários: quase completo nas cidades, pode faltar alguma escola no interior. Mais escuro = mais escolas face às casas.' },
  f_hea: { prop: 'hea1k', src: 'par', pal: SEQ, f: (v) => fmt.n(v, 1), label: 'Saúde por 1000 casas (freguesia)',
    help: 'Hospitais, centros de saúde, clínicas e consultórios no OpenStreetMap (© contribuidores do OpenStreetMap) por 1000 alojamentos do Censos 2021. Pode faltar algum no interior. Mais escuro = mais oferta face às casas.' },
  f_bold: { prop: 'bold', src: 'par', pal: SEQ, f: (v) => fmt.pct(v, 0), label: 'Edifícios antes de 1961 (Censos 2021)',
    help: 'Parte dos edifícios da freguesia construídos antes de 1961 (Censos 2021). Mais escuro = parque mais antigo: centros históricos e aldeias. Casas antigas podem ter mais obras e pior eficiência energética, mas também é onde está o património.' },
  f_brep: { prop: 'brep', src: 'par', pal: SEQ, f: (v) => fmt.pct(v, 0), label: 'Edifícios a precisar de obras (Censos 2021)',
    help: 'Parte dos edifícios da freguesia com necessidades médias ou profundas de reparação no Censos 2021 (avaliação do recenseador, do exterior). Mais escuro = mais edifícios degradados. Muitos foram reabilitados desde 2021, sobretudo nas cidades.' },
  f_lic: { prop: 'lic100', src: 'par', pal: SEQ, f: (v) => fmt.n(v, 1), label: 'Casas novas licenciadas por 100 (3 anos)',
    help: 'Fogos licenciados em construções novas para habitação nos últimos 3 anos (INE), por 100 alojamentos existentes no Censos 2021. Mais escuro = mais casas novas a caminho face às que já existem: mais oferta nova (e mais concorrência para quem constrói ou vende).' },
  f_fl: { prop: 'fl', src: 'par', pal: SEQ, f: (v) => fmt.n(v, 1) + '%', label: 'Zona inundável: % da área (freguesia)',
    help: 'Parte da área da freguesia dentro das zonas inundáveis cartografadas pela APA (Diretiva das Inundações, cheia com período de retorno de cerca de 100 anos). Só estão cartografadas as áreas de risco potencial significativo do continente: sem cor não quer dizer sem risco. A área não diz quantas casas estão lá dentro — confirma a rua no mapa do SNIAmb.' },
  f_rg: { prop: 'rent_g3y', src: 'par', pal: SEQ, f: (v) => fmt.spct(v, 0), label: 'Renda: variação 3 anos (freguesia)',
    help: 'Variação da renda mediana de novos contratos da freguesia face a 3 anos antes (INE). Mais escuro = renda a subir mais. Só freguesias onde o INE publica a renda; com poucos contratos salta muito.' },
  f_g1y: { prop: 'g1y', src: 'par', pal: SEQ, f: (v) => fmt.pct(v), label: 'Var. 12m (freguesia)',
    help: 'Variação do preço mediano da freguesia face a um ano antes. Com poucas vendas, salta muito: lê com cautela.' },
};
let LEVEL = 'c', PAR = null, PGJ = null, PARBY = {};
let serP = null, SER = false, parP = null;
function ensureSeries() {
  if (!serP) {
    serP = j('data/series.json').then((d) => {
      MUNIS.forEach((m) => Object.assign(m, { series: { price: [], rent: [] } }, d[m.dico] || {}));
    }).catch((e) => { console.error('séries:', e); MUNIS.forEach((m) => { m.series = m.series || { price: [], rent: [] }; }); })
      .then(() => { SER = true; });
  }
  return serP;
}
function ensurePar() {
  if (!parP) {
    parP = j('data/freguesias.json').then((d) => {
      PAR = d; PARBY = Object.fromEntries(PAR.rows.map((r) => [r.code, r]));
      parishDerive();          // calcula irs_m, ef, vac, sec antes de ver que indicadores têm dados
      [...$('#metric-f').options].forEach((o) => {
        const pm = PMETRICS[o.value];
        if (pm && !PAR.rows.some((r) => r[pm.prop] != null)) o.remove();
      });
      renderParList();
    }).catch(() => { PAR = null; });
  }
  return parP;
}
function parishDerive() {
  if (!PAR) return;
  const rate = affRate();
  PAR.rows.forEach((r) => {
    r.irs_m = r.irs_median != null ? r.irs_median / 12 : null;
    r.vac = r.vacant_share; r.sec = r.secondary_share; r.al100 = r.al_per_100; r.sch1k = r.school_per_1000; r.hea1k = r.health_per_1000; r.fl = r.flood_pct; r.bold = r.bld_old_share; r.brep = r.bld_repair_share; r.lic100 = r.lic_per_100;
    const pay = r.price != null ? annuity(r.price * AFF.area * (1 - AFF.down / 100), rate, AFF.years) : null;
    r.ef = pay != null && r.irs_m ? pay / (r.irs_m * AFF.earners) : null;
  });
  if (PGJ) {
    PGJ.features.forEach((f) => { const r = PARBY[f.properties.code]; ['irs_m', 'ef', 'vac', 'sec', 'rent_g3y', 'al100', 'sch1k', 'hea1k', 'fl', 'bold', 'brep', 'lic100'].forEach((k) => { f.properties[k] = r ? r[k] ?? null : null; }); });
    if (MAP && MAP.getSource('f')) MAP.getSource('f').setData(PGJ);
  }
}
const curMetric = () => (LEVEL === 'f' ? PMETRICS[$('#metric-f').value] : METRICS[$('#metric').value]);
function quantile(sorted, q) { const i = (sorted.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i); return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo); }
function domain(m) {
  if (m.fixed) return m.fixed;
  const src = m.src === 'par' ? (PAR ? PAR.rows.map((r) => r[m.prop]) : []) : MUNIS.map(METRIC_VAL[m.prop]);
  const v = src.filter((x) => x != null).sort((a, b) => a - b);
  if (v.length < 2) return [0, 1];
  const lo = quantile(v, 0.05), hi = quantile(v, 0.95);
  if (m.diverge) { const a = Math.max(Math.abs(lo), Math.abs(hi)) || 1; return [-a, a]; }
  return lo === hi ? [lo, lo + 1] : [lo, hi];
}
function stops(m) {
  const [lo, hi] = domain(m);
  return m.pal.flatMap((c, i) => [lo + ((hi - lo) * i) / (m.pal.length - 1), c]);
}

// ---------- nacional
function renderNational() {
  const n = NAT, ov = n.overall;
  $('#nat-score').innerHTML = ov == null
    ? '<div class="muted">Sem dados macro suficientes</div>'
    : `<div class="num">${Math.round(ov)}</div><div>${pill(n.band)}</div><div class="muted">score macro (0–100) ${info('nat_score')}</div>`;
  const li = Object.entries(n.components).map(([key, c]) => {
    const isPct = /anual|Crescimento/.test(c.label);
    const val = c.value == null ? '—' : isPct ? fmt.pct(c.value) : fmt.n(c.value, 2);
    const band = c.score == null ? null : c.score < 40 ? 'green' : c.score < 70 ? 'amber' : 'red';
    return `<li><span>${esc(c.label)} ${info(key)}</span><span>${val} ${pill(band, c.score == null ? 'n/d' : Math.round(c.score))}</span></li>`;
  });
  $('#nat-components').innerHTML = li.join('') || '<li class="muted">Sem componentes disponíveis</li>';
  $('#nat-read').innerHTML = natReadList(n);
  const fHpi = (v) => fmt.n(v, 1) + ' (2015 = 100)';
  lineChart('chart-hpi', 'HPI', [
    { name: 'Nominal', data: n.series.hpi, fmt: fHpi },
    ...(n.series.hpi_real && n.series.hpi_real.length ? [{ name: 'Real (sem inflação)', data: n.series.hpi_real, fmt: fHpi, dashed: true }] : []),
  ], { notitle: true, refs: [{ y: 100, label: '2015' }] });
  lineChart('chart-credit', 'Crédito/PIB', [{ name: 'Desvio crédito/PIB', data: n.series.credit_gap || [], fmt: (v) => fmt.n(v, 1) + ' p.p.' }],
    { notitle: true, refs: [{ y: 0, label: 'tendência' }, { y: 10, label: 'alerta (+10)' }] });
  renderEuribor();
}

function renderEuribor() {
  const sel = $('#euribor-sel').value, S = NAT.series;
  const all = [['3M', S.euribor_3m], ['6M', S.euribor_6m], ['12M', S.euribor_12m]];
  const pick = sel === 'all' ? all : all.filter(([n]) => n.toLowerCase() === sel);
  const series = pick.map(([name, data]) => ({ name, data: data || [] })).filter((x) => x.data.length);
  const fE = (v) => fmt.n(v, 2) + ' %';
  lineChart('chart-euribor', 'Euribor', series.map((x) => ({ ...x, fmt: fE })), { notitle: true, refs: [{ y: 0, label: '0 %' }] });
}

// Traduz os números do score nacional em frases — a leitura que, de outra forma, só se tem perguntando.
const NAT_BAND_TXT = {
  green: 'poucos sinais de sobreaquecimento neste momento.',
  amber: 'há sinais presentes, mas não os suficientes para soar o alarme.',
  red: 'a maioria dos sinais aponta para sobreaquecimento — historicamente associado a mais risco de correção ' +
    'nos 3 anos seguintes (ver o separador "Método"), mas isso não é uma certeza, nem diz quando.',
};
const NAT_DESCR = {
  hpi_yoy: (c) => `Os preços da habitação (HPI) sobem ${fmt.pct(c.value)} ao ano — ` +
    (c.score >= 65 ? 'ritmo invulgarmente rápido face à história da série.'
      : c.score <= 35 ? 'ritmo lento face ao habitual.' : 'perto do ritmo típico.'),
  hpi_trend_dev: (c) => `O índice está ${fmt.n(Math.abs(c.value), 1)} desvios-padrão ${c.value >= 0 ? 'acima' : 'abaixo'} ` +
    `da sua tendência de longo prazo — ${Math.abs(c.value) >= 1.5 ? 'bastante fora do habitual.' : 'relativamente perto da tendência.'}`,
  euribor_change_12m: (c) => `A Euribor 12M ${c.value >= 0 ? 'subiu' : 'desceu'} ${fmt.n(Math.abs(c.value), 2)} p.p. no último ano — ` +
    (c.value >= 0 ? 'crédito mais caro, o que tende a arrefecer a procura.' : 'crédito mais barato, o que tende a aquecer a procura.'),
  credit_gap: (c) => `O crédito ao setor privado está ${fmt.n(Math.abs(c.value), 1)} p.p. ${c.value >= 0 ? 'acima' : 'abaixo'} ` +
    `da sua tendência de longo prazo — ${c.value >= 10 ? 'zona de alerta de alavancagem alta.'
      : c.value <= -10 ? 'desalavancagem: o crédito não está a alimentar os preços.' : 'perto da tendência.'}`,
};
function natReadList(n) {
  if (n.overall == null) return '<li class="muted">Sem dados macro suficientes para uma leitura.</li>';
  const li = [`Score global de ${fmt.n(n.overall)}, na faixa <b>${esc(BAND_LABEL[n.band] || 'n/d')}</b>: ${esc(NAT_BAND_TXT[n.band] || '')}`];
  const withScore = [];
  Object.entries(n.components).forEach(([key, c]) => {
    if (c.value == null || c.score == null || !NAT_DESCR[key]) return;
    li.push(`${esc(NAT_DESCR[key](c))} <span class="muted">(score ${fmt.n(c.score)})</span>`);
    withScore.push([key, c]);
  });
  if (withScore.length > 1) {
    const [, top] = withScore.slice().sort((a, b) => b[1].score - a[1].score)[0];
    li.push(`O sinal mais forte agora é <b>${esc(top.label)}</b> (score ${fmt.n(top.score)}).`);
  }
  return li.map((t) => `<li>${t}</li>`).join('');
}

function lineChart(id, title, series, opts = {}) {
  const el = document.getElementById(id);
  // Liberta SEMPRE a instância anterior (mesmo que já não esteja em `charts`): o ECharts prende-se ao
  // elemento, e limpar o innerHTML sem dispose deixava o gráfico seguinte em branco.
  const prev = echarts.getInstanceByDom(el);
  if (prev) prev.dispose();
  delete charts[id];
  el.innerHTML = '';
  if (!series.some((s) => s.data && s.data.length)) { el.innerHTML = `<p class="muted">${esc(title)}: sem dados</p>`; return; }
  charts[id] = echarts.init(el);
  const txt = css('--muted'), line = css('--line');
  const crowded = !!opts.names || series.length > 1;
  const refs = (opts.refs || []).map((r) => ({ yAxis: r.y, label: { show: true, formatter: r.label, color: txt, fontSize: 10, position: 'insideEndTop' } }));
  const yAxis = [0, 1].slice(0, opts.dual ? 2 : 1).map((i) => ({
    type: 'value', scale: true, name: opts.names && opts.names[i], nameTextStyle: { color: txt, fontSize: 11, align: i ? 'right' : 'left' },
    axisLabel: { color: txt }, splitLine: { show: !i, lineStyle: { color: line } },
  }));
  charts[id].setOption({
    animation: false, color: [css('--accent'), '#e08a3b', '#8bc16a', '#b07cc6'],
    title: opts.notitle ? undefined : { text: title, textStyle: { fontSize: 12, color: txt, fontWeight: 500 } },
    grid: { left: 46, right: opts.dual ? 50 : 12, top: crowded ? (opts.notitle ? 34 : 50) : (opts.notitle ? 12 : 34), bottom: 24 },
    tooltip: {
      trigger: 'axis', confine: true,
      formatter: (ps) => {
        const a = (Array.isArray(ps) ? ps : [ps]).filter((p) => p.value && p.value[1] != null);
        if (!a.length) return '';
        return `<b>${esc(a[0].axisValueLabel || a[0].value[0])}</b><br>` + a.map((p) => {
          const f = (series[p.seriesIndex] && series[p.seriesIndex].fmt) || ((v) => String(v));
          return `${p.marker} ${esc(p.seriesName)}: <b>${esc(f(p.value[1]))}</b>`;
        }).join('<br>');
      },
    },
    // Com eixos duplos e nome em cada eixo, a legenda ficaria por cima do nome do eixo direito
    // (ambos no canto superior direito): o nome do eixo já diz a que série pertence cada linha.
    legend: (series.length > 1 && !(opts.dual && opts.names)) ? { top: 0, right: 0, textStyle: { color: txt } } : undefined,
    xAxis: { type: 'category', data: [...new Set(series.flatMap((s) => s.data.map((d) => d[0])))].sort(), axisLabel: { color: txt }, axisLine: { lineStyle: { color: line } } },
    yAxis,
    series: series.map((s, i) => ({
      name: s.name, type: 'line', showSymbol: !!s.dots, symbolSize: 6, smooth: false, yAxisIndex: s.axis || 0, connectNulls: true, data: s.data,
      lineStyle: s.dashed ? { type: 'dashed', width: 2 } : { width: 2 },
      ...(i === 0 && refs.length ? { markLine: { silent: true, symbol: 'none', lineStyle: { type: 'dotted', color: txt, width: 1 }, data: refs } } : {}),
    })),
  }, true);
}

// ---------- mapa
function metricExpr(m) {
  return ['case', ['==', ['get', m.prop], null], css('--none'), ['interpolate', ['linear'], ['to-number', ['get', m.prop]], ...stops(m)]];
}
function renderLegend(m) {
  const [lo, hi] = domain(m);
  $('#legend').innerHTML = `<span>${m.f(lo)}</span><span class="bar" style="background:linear-gradient(90deg,${m.pal.join(',')})"></span><span>${m.f(hi)}</span><span>· ${esc(m.label)}</span>`;
  $('#map-help').textContent = m.help || '';
}
const BOUNDS = { pt: [[-9.7, 36.85], [-6.1, 42.2]], az: [[-31.4, 36.8], [-24.9, 39.8]], ma: [[-17.4, 32.55], [-16.15, 33.15]] };
function fitTo(k) {
  if (!MAP) return;
  if (k === 'pt' && META.demo) {
    const b = new maplibregl.LngLatBounds();
    const ext = (c) => (typeof c[0] === 'number' ? b.extend(c) : c.forEach(ext));
    GEO.features.forEach((f) => ext(f.geometry.coordinates));
    MAP.fitBounds(b, { padding: 12, animate: false }); return;
  }
  MAP.fitBounds(BOUNDS[k], { padding: 12, duration: k === 'pt' ? 0 : 500 });
}
function initMap() {
  if (!GEO) { $('#mapsec').insertAdjacentHTML('beforeend', '<p class="muted">Geometrias indisponíveis nesta build; veja o ranking abaixo.</p>'); $('#map').hidden = true; return; }
  const m = METRICS[$('#metric').value];
  MAP = new maplibregl.Map({ container: 'map', style: { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': css('--bg') } }] }, attributionControl: false });
  MAP.addControl(new maplibregl.NavigationControl({ showCompass: false }));
  MAP.on('load', () => {
    MAP.addSource('c', { type: 'geojson', data: GEO, promoteId: 'dico' });
    MAP.addLayer({ id: 'fill', type: 'fill', source: 'c', paint: { 'fill-color': metricExpr(m), 'fill-opacity': 0.9 } });
    MAP.addLayer({ id: 'line', type: 'line', source: 'c', paint: { 'line-color': css('--card'), 'line-width': ['case', ['boolean', ['feature-state', 'sel'], false], 2.5, 0.5] } });
    fitTo('pt');
    const pop = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 8 });
    const nz = (x) => (x == null || x === 'null' || x === '' ? null : Number(x));
    MAP.on('mousemove', 'fill', (e) => {
      const f = e.features[0]; if (!f) return;
      const p = f.properties, k = $('#metric').value;
      const val = METRICS[k].f(nz(p[METRICS[k].prop]));
      pop.setLngLat(e.lngLat).setHTML(`<b>${esc(p.name)}</b><br>${esc(METRICS[k].label)}: ${esc(val)}<br><span style="color:#555">clica para o detalhe</span>`).addTo(MAP);
    });
    MAP.on('mouseleave', 'fill', () => pop.remove());
    MAP.on('click', 'fill', (e) => e.features[0] && select(e.features[0].properties.dico));
    MAP.on('mouseenter', 'fill', () => (MAP.getCanvas().style.cursor = 'pointer'));
    MAP.on('mouseleave', 'fill', () => (MAP.getCanvas().style.cursor = ''));
  });
  renderLegend(m);
}
function updateMetric() {
  const m = curMetric();
  const layer = LEVEL === 'f' ? 'f-fill' : 'fill';
  if (MAP && MAP.getLayer(layer)) MAP.setPaintProperty(layer, 'fill-color', metricExpr(m));
  renderLegend(m);
}
async function addParishLayer() {
  if (MAP.getSource('f')) return true;
  let gj;
  try { gj = await j('data/freguesias.geojson'); } catch { return false; }
  PGJ = gj; parishDerive();
  MAP.addSource('f', { type: 'geojson', data: gj, promoteId: 'code' });
  MAP.addLayer({ id: 'f-fill', type: 'fill', source: 'f', paint: { 'fill-color': metricExpr(curMetric()), 'fill-opacity': 0.92 } }, 'line');
  MAP.addLayer({ id: 'f-line', type: 'line', source: 'f', paint: { 'line-color': css('--card'), 'line-width': 0.4 } }, 'line');
  const pop = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 8 });
  const nz = (x) => (x == null || x === 'null' || x === '' ? null : Number(x));
  MAP.on('mousemove', 'f-fill', (e) => {
    const f = e.features[0]; if (!f) return;
    const p = f.properties, m = curMetric(), conc = BY[String(p.code).slice(0, 4)];
    pop.setLngLat(e.lngLat).setHTML(`<b>${esc(p.name || "Freguesia sem dados")}</b>${conc ? ` <span style="color:#555">(${esc(conc.name)})</span>` : ''}<br>${esc(m.label)}: ${esc(m.f(nz(p[m.prop])))}<br>€/m²: ${esc(fmt.eur(nz(p.price)))}<br><span style="color:#555">clica para o concelho</span>`).addTo(MAP);
  });
  MAP.on('mouseleave', 'f-fill', () => pop.remove());
  MAP.on('click', 'f-fill', (e) => { const f = e.features[0]; if (f) select(String(f.properties.code).slice(0, 4)); });
  MAP.on('mouseenter', 'f-fill', () => (MAP.getCanvas().style.cursor = 'pointer'));
  MAP.on('mouseleave', 'f-fill', () => (MAP.getCanvas().style.cursor = ''));
  return true;
}
async function setLevel(lvl) {
  if (lvl === 'f') await ensurePar();
  if (lvl === 'f' && !(PAR && PAR.with_map)) {
    $('#map-help').textContent = PAR && PAR.rows.length
      ? 'As fronteiras das freguesias não estão disponíveis nesta build. A lista de freguesias por concelho continua no detalhe de cada concelho, e as mais baratas do que as vizinhas aparecem abaixo quando houver fronteiras.'
      : 'Sem dados de freguesias nesta build.';
    return;
  }
  LEVEL = lvl;
  document.querySelectorAll('#lvlnav .btn').forEach((b) => b.classList.toggle('on', b.dataset.lvl === lvl));
  $('#metric').hidden = lvl === 'f';
  $('#metric-f').hidden = lvl !== 'f';
  $('#par-list').hidden = lvl !== 'f';
  if (MAP && MAP.getLayer('fill')) {
    if (lvl === 'f' && !(await addParishLayer())) { LEVEL = 'c'; return setLevel('c'); }
    MAP.setLayoutProperty('fill', 'visibility', lvl === 'f' ? 'none' : 'visible');
    ['f-fill', 'f-line'].forEach((id) => MAP.getLayer(id) && MAP.setLayoutProperty(id, 'visibility', lvl === 'f' ? 'visible' : 'none'));
  }
  updateMetric();
}
function renderParList() {
  const el = $('#par-list');
  if (!PAR) return;
  const ok = PAR.rows.filter((r) => r.rel_nb != null);
  if (!ok.length) { el.innerHTML = rentRisers(); return; }
  const item = (r) => `<li><span>${lnk(r.dico, r.name)} <span class="muted">(${esc((BY[r.dico] || {}).name || r.dico)})</span></span><span class="v">${fmt.spct(r.rel_nb, 0)} <span class="muted">${fmt.eur(r.price)}/m² · ${fmt.spct(r.rel_muni, 0)} vs concelho</span></span></li>`;
  const cheap = ok.slice().sort((a, b) => a.rel_nb - b.rel_nb).slice(0, 12).map(item).join('');
  el.innerHTML = `<h3>Freguesias mais baratas do que as vizinhas ${info('parishes')}</h3>
    <p class="muted">Preço mediano de venda (${qpt(PAR.period)}) face à mediana das freguesias vizinhas com dados. Pode ser oportunidade, ou só casas diferentes (mais pequenas, mais antigas, a precisar de obras): confirma no terreno.</p>
    <ul class="ol-list">${cheap}</ul>${rentRisers()}`;
}
function rentRisers() {
  const ok = PAR.rows.filter((r) => r.rent_g3y != null && (r.rent_contracts == null || r.rent_contracts >= 50));
  if (ok.length < 10) return '';
  const y = (ok.find((r) => r.rent_year) || {}).rent_year;
  const it = (r) => `<li><span>${lnk(r.dico, r.name)} <span class="muted">(${esc((BY[r.dico] || {}).name || r.dico)})</span></span><span class="v">${fmt.spct(r.rent_g3y, 0)} <span class="muted">${fmt.eur2(r.rent)}/m²${r.rent_contracts != null ? ` · ${fmt.n(r.rent_contracts, 0)} contratos` : ''}</span></span></li>`;
  return `<h3>Freguesias onde a renda mais subiu ${info('rent_parish')}</h3>
    <p class="muted">Renda mediana de novos contratos em ${y ?? '—'} face a 3 anos antes; só freguesias com pelo menos 50 novos contratos no ano.</p>
    <ul class="ol-list wrap-list">${ok.sort((a, b) => b.rent_g3y - a.rent_g3y).slice(0, 12).map(it).join('')}</ul>`;
}
function renderParTable(dico) {
  if (!PAR) { $('#d-par').hidden = true; return; }
  const rows = PAR ? PAR.rows.filter((r) => r.dico === dico).sort((a, b) => (b.price ?? -1) - (a.price ?? -1) || String(a.name).localeCompare(String(b.name), 'pt')) : [];
  $('#d-par').hidden = !rows.length;
  if (!rows.length) return;
  const has = (k) => rows.some((r) => r[k] != null);
  const hasP = has('price'), hasRent = has('rent'), hasNb = has('rel_nb'), hasIrs = has('irs_median'), hasCen = has('vacant_share');
  const hasRg = has('rent_g3y'), hasAl = has('al_n'), hasOsm = has('n_school'), hasFl = PAR.rows.some((r) => r.flood_pct != null), hasBld = has('bld_old_share'), hasLic = has('lic_3y');
  const th = [['Freguesia', true], ['€/m²', hasP], ['Face ao concelho', hasP], ['Face às vizinhas', hasNb], ['Var. 12m', hasP], ['Renda €/m²', hasRent], ['Renda 3 anos', hasRg],
    ['IRS €/mês', hasIrs], ['Esforço', hasP && hasIrs], ['Vagos', hasCen], ['2.ª hab.', hasCen], ['AL /100 casas', hasAl], ['Escolas · saúde · estações', hasOsm], ['Zona inundável', hasFl], ['Edifícios: antes de 1961 · a precisar de obras', hasBld], ['Casas novas licenciadas (3 anos)', hasLic]];
  const td = (r) => [`${esc(r.name)}${r.volatile ? ' <span class="muted" title="Mediana muito instável (poucas vendas): entre as 25% de freguesias que mais oscilam">⚠ volátil</span>' : ''}`, fmt.eur(r.price), fmt.spct(r.rel_muni, 0), fmt.spct(r.rel_nb, 0), fmt.pct(r.g1y), r.rent == null ? '—' : fmt.eur2(r.rent), fmt.spct(r.rent_g3y, 0),
    fmt.eur(r.irs_m), fmt.pct(r.ef, 0), fmt.pct(r.vacant_share, 0), fmt.pct(r.secondary_share, 0), r.al_n == null ? '—' : `${fmt.n(r.al_per_100, 1)} <span class="muted">(${fmt.n(r.al_n, 0)})</span>`,
    r.n_school == null ? '—' : `${fmt.n(r.n_school, 0)} · ${fmt.n(r.n_health, 0)} · ${fmt.n(r.n_station, 0)}`,
    r.flood_pct == null ? '—' : `${fmt.n(r.flood_pct, r.flood_pct < 1 ? 1 : 0)}% da área`,
    r.bld_old_share == null ? '—' : `${fmt.pct(r.bld_old_share, 0)} · ${fmt.pct(r.bld_repair_share, 0)}`,
    r.lic_3y == null ? '—' : `${fmt.n(r.lic_3y, 0)}${r.lic_per_100 != null ? ` <span class="muted">(${fmt.n(r.lic_per_100, 1)}/100 casas)</span>` : ''}`];
  $('#d-par-table').innerHTML = `<thead><tr>${th.filter((x) => x[1]).map((x) => `<th>${x[0]}</th>`).join('')}</tr></thead><tbody>` +
    rows.map((r) => `<tr>${td(r).filter((_, i) => th[i][1]).map((v) => `<td>${v}</td>`).join('')}</tr>`).join('') + '</tbody>';
  const np = rows.filter((r) => r.price != null).length;
  $('#d-par-note').textContent = `${rows.length} freguesias; ${np} com preço publicado pelo INE (${qpt(PAR.period)}, últimos 12 meses) — as restantes têm poucas vendas.${hasRent ? ` Renda: novos contratos em ${rows.find((r) => r.rent_year)?.rent_year ?? '—'}.` : ''}${hasIrs ? ` IRS: mediana após imposto por pessoa que declara (${rows.find((r) => r.irs_year)?.irs_year ?? '—'}), ÷ 12; esforço com a casa e o crédito da calculadora.` : ''}${hasCen ? ' Vagos e 2.ª habitação: Censos 2021.' : ''}${hasAl ? ' AL: registos no RNAL (Turismo de Portugal) por 100 alojamentos do Censos 2021, entre parênteses o n.º de registos (registado não quer dizer ativo).' : ''}${hasOsm ? ' Escolas, saúde (hospitais, centros de saúde, clínicas) e estações de comboio e metro no OpenStreetMap (© contribuidores do OpenStreetMap): o que está no mapa, que pode estar incompleto no interior.' : ''}${hasFl ? ' Zona inundável: parte da área da freguesia nas zonas inundáveis cartografadas pela APA (cheia de ~100 anos); — = sem zona cartografada, o que não quer dizer sem risco (só estão cartografadas as áreas de risco significativo do continente).' : ''}${hasBld ? ' Edifícios: Censos 2021, parte construída antes de 1961 e parte com necessidades médias ou profundas de reparação.' : ''}${hasLic ? ` Casas novas licenciadas: fogos em construções novas para habitação nos últimos 3 anos (INE, até ${rows.find((r) => r.lic_year)?.lic_year ?? '—'}), entre parênteses por 100 casas existentes.` : ''} Medianas de freguesia assentam em poucas vendas — diferenças grandes podem ser só o tipo de casas vendidas.${rows.some((r) => r.volatile) ? ' ⚠ volátil: mediana entre as 25% de freguesias que mais oscilam de trimestre para trimestre — lê com cautela.' : ''}`;
}

// ---------- detalhe / comparação
// contexto: mediana e posição do concelho entre todos
const col = (g) => MUNIS.map(g).filter((x) => x != null && !Number.isNaN(x));
const median = (arr) => (arr.length ? quantile([...arr].sort((x, y) => x - y), 0.5) : null);
const ctx = (g, v, f) => {
  if (v == null) return '';
  const all = col(g); if (all.length < 5) return '';
  const above = Math.round((all.filter((x) => x < v).length / all.length) * 100);
  return `<span class="ctx">mediana dos concelhos ${f(median(all))} · acima de ${above}%</span>`;
};
const rel = (x) => `${Math.round(Math.abs(x) * 100)}% ${x >= 0 ? 'acima' : 'abaixo'}`;
function readList(m) {
  const li = [];
  const mp = median(col((x) => x.price));
  if (m.price != null && mp) li.push(`Preço de ${fmt.eur(m.price)}/m²: ${m.price / mp >= 2 ? fmt.n(m.price / mp, 1) + '× a' : rel(m.price / mp - 1) + ' da'} mediana dos concelhos (${fmt.eur(mp)}).`);
  const mg = median(col((x) => x.price_growth_1y));
  if (m.price_growth_1y != null) li.push(`Subiu ${fmt.pct(m.price_growth_1y)} em 12 meses (mediana dos concelhos: ${fmt.pct(mg)}) e ${fmt.pct(m.price_growth_3y)} em 3 anos${m.price_growth_1y_real != null ? `; descontada a inflação, ${fmt.spct(m.price_growth_1y_real)} e ${fmt.spct(m.price_growth_3y_real)}` : ', sem descontar inflação'}.`);
  if (m.price_qoq != null && m.score_prev != null && CH) li.push(`Desde ${qpt(CH.prev_period)}: preço ${fmt.spct(m.price_qoq)} no trimestre; score de ${fmt.n(m.score_prev)} para ${fmt.n(m.score_overall)}${m.band_prev && m.band_prev !== m.band ? ` (mudou de ${BAND_LABEL[m.band_prev]} para ${BAND_LABEL[m.band] || 'n/d'})` : ''}.`);
  const my = median(col((x) => x.gross_yield));
  if (m.gross_yield != null && my != null) {
    li.push(`Rendibilidade bruta de ${fmt.pct(m.gross_yield, 2)} (mediana ${fmt.pct(my, 2)}): ${m.gross_yield < my ? 'o preço está esticado face à renda, pois cada € investido rende menos do que no concelho típico' : 'a renda paga melhor o preço do que no concelho típico'}.`);
  } else li.push('Sem renda publicada pelo INE para este concelho (poucos contratos): não há rendibilidade nem preço/renda, e o score assenta só no ritmo de subida dos preços.');
  if (m.aff_pay != null) li.push(affReadTxt(m));
  if (m.vacant_share != null) {
    const mv = median(col((x) => x.vacant_share)), ms = median(col((x) => x.secondary_share));
    li.push(`Censos 2021: ${fmt.pct(m.vacant_share, 0)} dos alojamentos estavam vagos (mediana dos concelhos ${fmt.pct(mv, 0)}; ${fmt.pct(m.vacant_market_share, 1)} para venda ou arrendamento) e ${fmt.pct(m.secondary_share, 0)} eram de residência secundária (mediana ${fmt.pct(ms, 0)}).`);
  }
  if (m.guests_12m != null) li.push(`Turismo: ${fmt.n(m.guests_12m, 0)} hóspedes nos 12 meses até ${esc(m.guests_until)} (${fmt.spct(m.guests_growth_1y, 0)} face aos 12 anteriores)${m.guests_al_share != null ? `, ${fmt.pct(m.guests_al_share, 0)} em alojamento local` : ''}${m.occupancy != null ? `; ocupação-cama de ${fmt.pct(m.occupancy, 0)} em ${m.occupancy_year}${m.occupancy_chg != null ? ` (${m.occupancy_chg >= 0 ? '+' : '−'}${fmt.n(Math.abs(m.occupancy_chg) * 100, 1)} p.p.)` : ''}` : ''}.`);
  if (m.beds_per_100 != null) li.push(`Alojamento turístico (${m.tourism_beds_year}): ${fmt.n(m.beds_per_100, 1)} camas por 100 alojamentos${m.al_beds_per_100 != null ? `, ${fmt.n(m.al_beds_per_100, 1)} delas em alojamento local` : ''} (mediana dos concelhos ${fmt.n(median(col((x) => x.beds_per_100)), 1)}; sem o alojamento local com menos de 10 camas).`);
  if (m.cycle_phase) li.push(`Ciclo: preço ${fmt.spct(m.price_growth_1y)} e compras com crédito ${fmt.spct(m.val_count_growth_1y, 0)} num ano — «${CYCLE_SHORT[m.cycle_phase]}»${m.cycle_phase === 'up_down' ? ', a fase típica de fim de ciclo (a procura arrefece antes dos preços)' : ''}.`);
  if (m.val_gap_chg != null) li.push(`A avaliação bancária está ${fmt.spct(m.val_gap, 0)} face ao preço pago e ${Math.abs(m.val_gap_chg) < 0.03 ? 'acompanhou os preços' : m.val_gap_chg < 0 ? `ficou ${fmt.n(-m.val_gap_chg * 100, 0)} p.p. mais para trás num ano (bancos mais cautelosos ou mais compras sem crédito)` : `avançou ${fmt.n(m.val_gap_chg * 100, 0)} p.p. mais do que o preço num ano`}.`);
  const sc = m.score_overall;
  if (sc != null) li.push(`Score ${fmt.n(sc)}: ${sc >= 70 ? 'entre os concelhos mais "esticados"' : sc >= 40 ? 'a meio do pelotão de concelhos' : 'entre os concelhos menos "esticados"'}. É uma posição relativa, não uma previsão de queda.`);
  const demoBits = [];
  if (m.population != null) demoBits.push(`${fmt.n(m.population, 0)} habitantes (${m.population_year})`);
  if (m.density != null) {
    const md = median(col((x) => x.density));
    demoBits.push(`${fmt.n(m.density, 0)} hab/km²${md ? ` (mediana ${fmt.n(md, 0)})` : ''}`);
  }
  if (m.migration_balance != null) demoBits.push(`saldo migratório ${m.migration_balance >= 0 ? '+' : ''}${fmt.n(m.migration_balance, 0)}/ano`);
  if (m.ageing_index != null) demoBits.push(`índice de envelhecimento ${fmt.n(m.ageing_index, 0)} (idosos por 100 jovens)`);
  if (demoBits.length) {
    const thin = m.density != null && m.density < 50;
    li.push(`Contexto demográfico: ${demoBits.join(', ')}.${thin ? ' Densidade baixa costuma significar poucas transações por trimestre — um salto grande em percentagem pode ser só uma ou duas vendas, não uma tendência de mercado.' : ''}`);
  }
  if (m.fc_price != null) {
    const now = m.nowcast_price != null ? `Estimativa para hoje (${qpt(m.nowcast_period)}): ${fmt.eur(m.nowcast_price)}/m², ${fmt.spct(m.nowcast_price / m.price - 1)} face ao último valor publicado. ` : '';
    const band = m.fc_lo80 != null ? ` — com 80% de probabilidade entre ${fmt.eur(m.fc_lo80)} e ${fmt.eur(m.fc_hi80)}` : '';
    const err = m.fc_mae != null ? ` No passado recente, a previsão para este concelho errou em média ${fmt.n(m.fc_mae * 100, 1)} p.p.` : '';
    li.push(`${now}Previsão para ${qpt(m.fc_period)}: ${fmt.eur(m.fc_price)}/m² (${fmt.spct(m.fc_growth_12m)} em 12 meses)${band}.${err}`);
  }
  if (m.rent_fc != null) li.push(`Renda de novos contratos prevista para ${m.rent_fc_year}: ${fmt.eur2(m.rent_fc)}/m² (${fmt.spct(m.rent_fc_growth)}), intervalo de 80% entre ${fmt.eur2(m.rent_fc_lo80)} e ${fmt.eur2(m.rent_fc_hi80)} — confiança baixa (só 6 anos de dados).`);
  if (m.fv_gap != null) {
    const g = m.fv_gap;
    li.push(`Face ao valor justo (${fmt.eur(m.fv_price)}/m²): ${Math.abs(g) <= 0.15 ? 'em linha com concelhos de fundamentos parecidos' : `${fmt.spct(g, 0)} — ${g > 0 ? 'mais caro' : 'mais barato'} do que rendimento, demografia, litoral e região explicam`}.${g > 0.15 ? ' Pode ser sobrevalorização ou algo que o modelo não vê (praia, turismo, universidade, qualidade das casas).' : ''}`);
  }
  if (m.typology_name) li.push(`Tipologia: «${m.typology_name}» (ver "Perspetivas").`);
  if (m.new_premium != null) li.push(`Casas novas a ${fmt.eur(m.price_new)}/m² e existentes a ${fmt.eur(m.price_existing)}/m²: as novas custam ${fmt.spct(m.new_premium, 0)}${m.new_premium > 0.3 ? ' — um prémio alto, comum onde a construção nova é de gama alta' : ''}.`);
  const tp = [['apartamentos', m.val_apt, m.apt_fc_growth_12m, m.apt_fc_lo80, m.apt_fc_hi80], ['moradias', m.val_house, m.house_fc_growth_12m, m.house_fc_lo80, m.house_fc_hi80]]
    .filter((x) => x[1] != null)
    .map(([n, v, g, lo, hi]) => `${n} ${fmt.eur(v)}/m²${g != null ? ` (previsão ${fmt.spct(g)} em 12 meses${lo != null ? `, 80% entre ${fmt.eur(lo)} e ${fmt.eur(hi)}` : ''})` : ''}`);
  if (tp.length) li.push(`Avaliação bancária: ${tp.join('; ')}.`);
  if (m.foreign_premium != null) li.push(`Compradores com domicílio no estrangeiro pagam ${fmt.eur(m.price_foreign)}/m², ${fmt.spct(m.foreign_premium, 0)} face aos residentes em Portugal (${fmt.eur(m.price_domestic)}/m²)${m.foreign_premium > 0.3 ? ' — sinal de procura externa forte' : ''}.`);
  if (m.companies_premium != null) li.push(`Empresas e outras entidades pagam ${fmt.eur(m.price_companies)}/m², ${fmt.spct(m.companies_premium, 0)} face às famílias (${fmt.eur(m.price_households)}/m²)${m.companies_premium > 0.3 ? ' — sinal de compra para investimento' : ''}.`);
  const tps = [['T0/T1', m.price_t01], ['T2', m.price_t2], ['T3', m.price_t3], ['T4+', m.price_t4]].filter((x) => x[1] != null);
  if (tps.length >= 2) li.push(`Preço por tipologia: ${tps.map(([k, v]) => `${k} ${fmt.eur(v)}/m²`).join(', ')}${m.price_apt_sales != null ? `; apartamentos ${fmt.eur(m.price_apt_sales)}/m²` : ''}.`);
  if (m.val_count != null && m.val_count_growth_1y != null) {
    const vt = [['apartamentos', m.val_count_apt, m.val_count_apt_growth_1y], ['moradias', m.val_count_house, m.val_count_house_growth_1y]]
      .filter((x) => x[1] != null).map(([k, n, g]) => `${k} ${fmt.n(n, 0)} (${fmt.spct(g, 0)})`);
    li.push(`Volume: ${fmt.n(m.val_count, 0)} avaliações bancárias nos últimos 3 meses, ${fmt.spct(m.val_count_growth_1y, 0)} num ano${vt.length ? ` — ${vt.join(', ')}` : ''}${m.val_count_growth_1y < -0.15 ? '. Queda forte do volume, que costuma anteceder abrandamento de preços' : m.val_count_growth_1y > 0.15 ? '. Mais compras com crédito' : ''}.`);
  }
  if (m.rent_q1 != null && m.rent_q3 != null) li.push(`Renda de novos contratos: 25% abaixo de ${fmt.eur2(m.rent_q1)}/m² e 25% acima de ${fmt.eur2(m.rent_q3)}/m²${m.rent_contracts != null ? `, em ${fmt.n(m.rent_contracts, 0)} contratos em ${m.rent_contracts_year}` : ''}.`);
  if (m.tourism_pc != null) {
    const mt = median(col((x) => x.tourism_pc));
    li.push(`Pressão turística: ${fmt.n(m.tourism_pc, 1)} dormidas por habitante no ano${mt != null ? ` (mediana dos concelhos ${fmt.n(mt, 1)})` : ''}.`);
  }
  if (m.volatile) li.push('⚠ Poucos negócios: o preço é muito volátil e o score foi atenuado. Lê estes números com cautela.');
  return li.map((t) => `<li>${esc(t)}</li>`).join('');
}

// Leque: preço publicado + estimativa/previsão com faixas de 50% e 80% (um só eixo).
function fanChart(id, m) {
  const el = document.getElementById(id);
  const prev = echarts.getInstanceByDom(el);
  if (prev) prev.dispose();
  delete charts[id];
  el.innerHTML = '';
  const hist = (m.series.price || []).slice(-12), f = m.fc;
  if (!f || !f.mid.length || !hist.length) { el.innerHTML = '<p class="muted">Sem previsão para este concelho.</p>'; return; }
  const [p0, v0] = hist[hist.length - 1];
  const periods = [...hist.map((h) => h[0]), ...f.periods];
  const at = (arr) => [[p0, v0], ...f.periods.map((p, i) => [p, arr[i]])];
  const hasBand = f.lo80.every((x) => x != null);
  const s1 = css('--s1'), txt = css('--muted'), line = css('--line');
  const rgba = (hex, a) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',')},${a})`;
  const band = (lo, hi, name, op) => [
    { name, type: 'line', stack: name, data: at(lo), lineStyle: { opacity: 0 }, itemStyle: { color: rgba(s1, op) }, symbol: 'none', silent: true },
    { name, type: 'line', stack: name, data: at(hi).map(([p, v], i) => [p, v - at(lo)[i][1]]), lineStyle: { opacity: 0 }, symbol: 'none',
      itemStyle: { color: rgba(s1, op) }, areaStyle: { color: rgba(s1, op) }, silent: true },
  ];
  const nowIdx = f.kind.lastIndexOf('nowcast');
  const past = (m.fc_past || []).filter((x) => hist.some((h) => h[0] === x.target));
  const pastBy = Object.fromEntries(past.map((x) => [x.target, x]));
  const s2 = css('--s2');
  charts[id] = echarts.init(el);
  charts[id].setOption({
    animation: false,
    grid: { left: 56, right: 16, top: 34, bottom: 24 },
    legend: { top: 0, right: 0, textStyle: { color: txt },
      data: ['Publicado (INE)', 'Estimativa e previsão', ...(past.length ? ['Previsto antes'] : []),
        ...(hasBand ? [{ name: '80%', icon: 'rect' }, { name: '50%', icon: 'rect' }] : [])] },
    tooltip: {
      trigger: 'axis', confine: true,
      formatter: (ps) => {
        const p = (Array.isArray(ps) ? ps : [ps])[0].axisValue;
        const hi = hist.find((h) => h[0] === p), i = f.periods.indexOf(p);
        const pb = pastBy[p];
        if (hi) return `<b>${esc(qpt(p))}</b><br>Publicado: <b>${fmt.eur(hi[1])}/m²</b>` + (pb
          ? `<br>Previsto a ${esc(pb.issued.split('-').reverse().join('/'))} (${pb.h} trim. antes): ${fmt.eur(pb.mid)}` +
            (pb.lo80 != null ? `<br>80%: ${fmt.eur(pb.lo80)} – ${fmt.eur(pb.hi80)} · ${hi[1] >= pb.lo80 && hi[1] <= pb.hi80 ? 'acertou no intervalo' : 'fora do intervalo'}` : '')
          : '');
        if (i < 0) return '';
        const kind = f.kind[i] === 'nowcast' ? 'Estimativa (ainda não publicado)' : 'Previsão';
        return `<b>${esc(qpt(p))}</b> · ${kind}<br>Central: <b>${fmt.eur(f.mid[i])}/m²</b>` +
          (f.lo80[i] != null ? `<br>50%: ${fmt.eur(f.lo50[i])} – ${fmt.eur(f.hi50[i])}<br>80%: ${fmt.eur(f.lo80[i])} – ${fmt.eur(f.hi80[i])}` : '');
      },
    },
    xAxis: { type: 'category', data: periods, axisLabel: { color: txt, formatter: qpt }, axisLine: { lineStyle: { color: line } } },
    yAxis: { type: 'value', scale: true, axisLabel: { color: txt, formatter: (v) => Math.round(v).toLocaleString('pt-PT') }, splitLine: { lineStyle: { color: line } } },
    series: [
      ...(hasBand ? [...band(f.lo80, f.hi80, '80%', 0.12), ...band(f.lo50, f.hi50, '50%', 0.22)] : []),
      { name: 'Publicado (INE)', type: 'line', data: hist, symbol: 'none', lineStyle: { width: 2, color: s1 }, itemStyle: { color: s1 } },
      ...(past.length ? [{ name: 'Previsto antes', type: 'scatter', data: past.map((x) => [x.target, x.mid]), symbolSize: 9,
        itemStyle: { color: s2, borderColor: css('--card'), borderWidth: 2 } }] : []),
      { name: 'Estimativa e previsão', type: 'line', data: at(f.mid), symbol: 'circle', symbolSize: 8, showSymbol: true,
        lineStyle: { width: 2, type: 'dashed', color: s1 }, itemStyle: { color: s1 },
        markLine: nowIdx >= 0 ? { silent: true, symbol: 'none', lineStyle: { type: 'solid', color: txt, width: 1 },
          label: { formatter: 'hoje', color: txt, fontSize: 10 }, data: [{ xAxis: f.periods[nowIdx] }] } : undefined },
    ],
  }, true);
}
function scoreWhy(m) {
  const parts = [['Subida do preço em 12 meses', m.score_part_g1y, fmt.pct(m.price_growth_1y)],
    ['Subida do preço em 3 anos', m.score_part_g3y, fmt.pct(m.price_growth_3y)],
    ['Rendibilidade baixa (renda ÷ preço)', m.score_part_yield, m.gross_yield == null ? 'sem renda publicada' : `rendibilidade ${fmt.pct(m.gross_yield, 2)}`]];
  const ok = parts.filter((x) => x[1] != null);
  if (!ok.length || m.score_overall == null) return '';
  const raw = ok.reduce((a, x) => a + x[1], 0) / ok.length;
  const bar = ([label, v, ctxt]) => `<div class="why-row"><span>${esc(label)}</span><span class="why-bar"><i style="width:${v == null ? 0 : Math.max(2, v)}%"></i></span><b>${v == null ? '—' : fmt.n(v)}</b><span class="muted">${esc(ctxt)}</span></div>`;
  return `<h3>Porque é este o score ${info('score_why')}</h3>${parts.map(bar).join('')}
    <p class="muted">Score = média ${ok.length < 3 ? `das ${ok.length} peças com dados` : 'das três peças'} = ${fmt.n(raw)}${m.volatile ? `; com dados voláteis é puxado para o meio: 50 + (${fmt.n(raw)} − 50) ÷ 2 = ${fmt.n(m.score_overall)}` : ''}. Cada número é o percentil entre concelhos (100 = o mais esticado).</p>`;
}
function select(dico, scroll = true) {
  const m = BY[dico]; if (!m) return;
  if (TAB !== 'mercado') showTab('mercado');
  if (!SER) { ensureSeries().then(() => select(dico, scroll)); return; }
  if (!parP) ensurePar().then(() => { if (selected === dico) { try { renderParTable(dico); } catch (e) { console.error(e); } } });
  if (MAP && MAP.getSource('c')) {
    if (selected) MAP.setFeatureState({ source: 'c', id: selected }, { sel: false });
    MAP.setFeatureState({ source: 'c', id: dico }, { sel: true });
  }
  selected = dico;
  $('#detail').hidden = false;
  $('#d-print-head').textContent = `Painel de Risco Imobiliário — ficha de ${m.name} · ${META.built_at.slice(0, 10)} · preços até ${qpt(META.latest_price_period)} · fontes: INE, BCE, Eurostat · não é aconselhamento financeiro`;
  $('#detail').style.borderLeftColor = `var(--${m.band || 'none'})`;
  $('#d-title').innerHTML = `${esc(m.name)} ${pill(m.band)} ${info('band')}${m.volatile ? ' ' + pill(null, '⚠ dados voláteis') + ' ' + info('volatile') : ''}`;
  const tile = (k, label, val, c = '') => `<div class="stat"><span class="muted">${label} ${info(k)}</span><b>${val}</b>${c}</div>`;
  $('#d-stats').innerHTML = [
    tile('price', 'Preço mediano', fmt.eur(m.price) + '/m²', ctx((x) => x.price, m.price, fmt.eur)),
    tile('g1y', 'Var. 12m', fmt.pct(m.price_growth_1y), ctx((x) => x.price_growth_1y, m.price_growth_1y, (v) => fmt.pct(v))),
    tile('g3y', 'Var. 3 anos', fmt.pct(m.price_growth_3y), ctx((x) => x.price_growth_3y, m.price_growth_3y, (v) => fmt.pct(v))),
    ...(m.price_growth_1y_real != null ? [tile('real', 'Var. 12m real', fmt.spct(m.price_growth_1y_real),
      `<span class="ctx">3 anos: ${fmt.spct(m.price_growth_3y_real)} · 5 anos: ${fmt.spct(m.price_growth_5y_real)}</span>`)] : []),
    tile('rent', 'Renda (novos contratos)', m.rent == null ? '—' : fmt.eur2(m.rent) + '/m²', ctx((x) => x.rent, m.rent, fmt.eur2)),
    tile('yield', 'Rendibilidade bruta', fmt.pct(m.gross_yield, 2), ctx((x) => x.gross_yield, m.gross_yield, (v) => fmt.pct(v, 2))),
    ...(m.tr5_real != null ? [tile('tr5', 'Retorno total real (5 anos)', `${fmt.spct(m.tr5_real, 1)}/ano`,
      `<span class="ctx">valorização real ${fmt.spct(m.tr5_price_real, 1)} + renda líquida ${fmt.pct(m.tr5_yield_net, 1)} · inflação ${fmt.pct(m.tr5_infl, 1)}/ano (${qpt(m.tr5_from)}–${qpt(m.tr5_to)})</span>`)] : []),
    tile('p2r', 'Preço/renda (anos)', fmt.n(m.price_to_rent_years, 1), ctx((x) => x.price_to_rent_years, m.price_to_rent_years, (v) => fmt.n(v, 1))),
    tile('p2i', 'Preço/rendimento (meses)', fmt.n(m.price_to_income_months, 1), ctx((x) => x.price_to_income_months, m.price_to_income_months, (v) => fmt.n(v, 1))),
    tile('r2i', 'Renda/rendimento', fmt.pct(m.rent_to_income, 1), ctx((x) => x.rent_to_income, m.rent_to_income, (v) => fmt.pct(v, 1))),
    ...(m.aff_effort != null ? [tile('effort', `Esforço de compra (${AFF.area} m²)`, fmt.pct(m.aff_effort, 0),
      `<span class="ctx">prestação ${fmt.eur(m.aff_pay)}/mês · ${fmt.n(m.aff_years_salary, 1)} anos de ${incTxt().short} · com +${fmt.n(AFF.shock, 0)} p.p. de juros: ${fmt.pct(m.aff_effort_stress, 0)} · ${ctx((x) => x.aff_effort, m.aff_effort, (v) => fmt.pct(v, 0)).replace(/<[^>]+>/g, '')}</span>`)] : []),
    ...(m.aff_rent_home != null ? [tile('buy_rent', 'Prestação vs renda', `${fmt.eur(m.aff_pay)} vs ${fmt.eur(m.aff_rent_home)}`,
      `<span class="ctx">${breakevenTxt(m.aff_breakeven)}${m.aff_rent_effort != null ? ` · renda = ${fmt.pct(m.aff_rent_effort, 0)} do ${incTxt().short}` : ''}${fcBeShort(m)}</span>`)] : []),
    ...(m.cycle_phase ? [tile('cycle', 'Ciclo preço–volume', esc(CYCLE_SHORT[m.cycle_phase]),
      `<span class="ctx">preço ${fmt.spct(m.price_growth_1y)} · compras com crédito ${fmt.spct(m.val_count_growth_1y, 0)} num ano</span>`)] : []),
    ...(m.val_gap != null ? [tile('val_gap', 'Avaliação vs preço pago', fmt.spct(m.val_gap, 0),
      `<span class="ctx">${m.val_gap_chg != null ? `${m.val_gap_chg >= 0 ? '+' : '−'}${fmt.n(Math.abs(m.val_gap_chg) * 100, 1)} p.p. num ano` : 'sem comparação a um ano'}</span>`)] : []),
    ...(m.irs_median != null ? [tile('irs', `Rendimento IRS (${m.irs_year})`, fmt.eur(m.irs_median / 12) + '/mês',
      `<span class="ctx">${fmt.eur(m.irs_median)}/ano por pessoa, após imposto${m.irs_growth_1y != null ? ` · ${fmt.spct(m.irs_growth_1y)} num ano` : ''}</span>`)] : []),
    ...(m.imi_rate != null || m.imi_parish_rates ? [tile('imi', `Taxa de IMI (${m.imi_year})`, m.imi_rate != null ? imiPct(m.imi_rate) : 'por freguesia',
      `<span class="ctx">${m.imi_rate == null ? 'taxas diferentes conforme a freguesia (ver Finanças)' : `do VPT (caderneta) por ano, cobrado em ${m.imi_year + 1}`}${m.imi_rate == null ? '' : m.imi_rate <= 0.003 ? ' · a mínima legal' : m.imi_rate >= 0.0045 ? ' · a máxima legal' : ''}${m.imi_ded_1 && m.imi_ded_2 && m.imi_ded_3 ? ` · IMI familiar: −${fmt.eur(m.imi_ded_1)}/−${fmt.eur(m.imi_ded_2)}/−${fmt.eur(m.imi_ded_3)} com 1/2/3+ dependentes` : m.imi_ded_1 === 0 ? ' · sem IMI familiar' : ''}${m.imi_parish_rates && m.imi_rate != null ? ' · há taxas diferentes em algumas freguesias' : ''}</span>`)] : []),
    ...(m.vacant_share != null ? [tile('census', 'Vagos / 2.ª habitação (2021)', `${fmt.pct(m.vacant_share, 0)} / ${fmt.pct(m.secondary_share, 0)}`,
      `<span class="ctx">vagos para venda ou arrendamento: ${fmt.pct(m.vacant_market_share, 1)} · ${fmt.n(m.census_total, 0)} alojamentos</span>`)] : []),
    ...(m.guests_12m != null ? [tile('tourism_guests', 'Hóspedes (12 meses)', `${fmt.n(m.guests_12m / 1000, m.guests_12m < 10000 ? 1 : 0)} mil`,
      `<span class="ctx">${fmt.spct(m.guests_growth_1y, 0)} num ano${m.guests_al_share != null ? ` · ${fmt.pct(m.guests_al_share, 0)} em AL` : ''}${m.occupancy != null ? ` · ocupação ${fmt.pct(m.occupancy, 0)} (${m.occupancy_year})` : ''}</span>`)] : []),
    ...(m.beds_per_100 != null ? [tile('beds', 'Camas turísticas /100 aloj.', `${m.al_beds_per_100 != null ? fmt.n(m.al_beds_per_100, 1) + ' AL · ' : ''}${fmt.n(m.beds_per_100, 1)} total`,
      `<span class="ctx">${m.tourism_beds_year}; AL = alojamento local com 10+ camas</span>`)] : []),
    tile('score_valuation', 'Score valorização', fmt.n(m.score_valuation)),
    tile('score_overall', 'Score global', fmt.n(m.score_overall)),
    ...(m.nowcast_price != null ? [tile('nowcast', `Estimativa hoje (${qpt(m.nowcast_period)})`, fmt.eur(m.nowcast_price) + '/m²',
      `<span class="ctx">${fmt.spct(m.nowcast_price / m.price - 1)} face ao último publicado</span>`)] : []),
    ...(m.fc_price != null ? [tile('fc12', `Previsão ${qpt(m.fc_period)}`, fmt.eur(m.fc_price) + '/m²',
      `<span class="ctx">${fmt.spct(m.fc_growth_12m)} em 12 meses${m.fc_lo80 != null ? ` · 80%: ${fmt.eur(m.fc_lo80)}–${fmt.eur(m.fc_hi80)}` : ''}</span>`)] : []),
    ...(m.rent_fc != null ? [tile('rent_fc', `Renda prevista ${m.rent_fc_year}`, fmt.eur2(m.rent_fc) + '/m²',
      `<span class="ctx">${fmt.spct(m.rent_fc_growth)} · 80%: ${fmt.eur2(m.rent_fc_lo80)}–${fmt.eur2(m.rent_fc_hi80)}</span>`)] : []),
    ...(m.fv_gap != null ? [tile('fv', 'Face ao valor justo', fmt.spct(m.fv_gap, 0),
      `<span class="ctx">valor justo ${fmt.eur(m.fv_price)}/m²</span>`)] : []),
    ...(m.price_new != null || m.price_existing != null ? [tile('new_old', 'Novas / existentes', `${fmt.eur(m.price_new)} / ${fmt.eur(m.price_existing)}`,
      m.new_premium != null ? `<span class="ctx">novas ${fmt.spct(m.new_premium, 0)} face às existentes</span>` : '')] : []),
    ...[['val_apt', 'apt', 'Apartamentos'], ['val_house', 'house', 'Moradias']].filter(([k]) => m[k] != null).map(([k, p, label]) =>
      tile('val_type', `${label} (avaliação)`, fmt.eur(m[k]) + '/m²',
        `<span class="ctx">${fmt.spct(m[k + '_growth_1y'])} num ano${m[p + '_fc_growth_12m'] != null ? ` · prev. ${fmt.spct(m[p + '_fc_growth_12m'])}` : ''}</span>`)),
    ...(m.rent_q1 != null ? [tile('rent_q', 'Renda 1.º–3.º quartil', `${fmt.eur2(m.rent_q1)}–${fmt.eur2(m.rent_q3)}`,
      m.rent_contracts != null ? `<span class="ctx">${fmt.n(m.rent_contracts, 0)} contratos em ${m.rent_contracts_year}</span>` : '')] : []),
    ...(m.foreign_premium != null ? [tile('foreign', 'Estrangeiros vs residentes', fmt.spct(m.foreign_premium, 0),
      `<span class="ctx">${fmt.eur(m.price_foreign)} vs ${fmt.eur(m.price_domestic)}/m²</span>`)] : []),
    ...(m.companies_premium != null ? [tile('companies', 'Empresas vs famílias', fmt.spct(m.companies_premium, 0),
      `<span class="ctx">${fmt.eur(m.price_companies)} vs ${fmt.eur(m.price_households)}/m²</span>`)] : []),
    ...(m.price_t2 != null || m.price_t3 != null ? [tile('tipologia', 'T2 / T3 (€/m²)', `${fmt.eur(m.price_t2)} / ${fmt.eur(m.price_t3)}`,
      `<span class="ctx">T0/T1 ${fmt.eur(m.price_t01)} · T4+ ${fmt.eur(m.price_t4)}</span>`)] : []),
    ...(m.val_count != null ? [tile('val_count', 'Avaliações (3 meses)', fmt.n(m.val_count, 0),
      `<span class="ctx">${fmt.spct(m.val_count_growth_1y, 0)} num ano${m.val_count_apt != null || m.val_count_house != null
        ? ` · apart. ${fmt.n(m.val_count_apt, 0)} (${fmt.spct(m.val_count_apt_growth_1y, 0)}) · morad. ${fmt.n(m.val_count_house, 0)} (${fmt.spct(m.val_count_house_growth_1y, 0)})` : ''}</span>`)] : []),
    ...(m.tourism_pc != null ? [tile('tourism', 'Dormidas por habitante', fmt.n(m.tourism_pc, 1),
      ctx((x) => x.tourism_pc, m.tourism_pc, (v) => fmt.n(v, 1)))] : []),
    ...(m.housing_credit_pc != null ? [tile('credit_pc', 'Crédito habitação/hab.', fmt.eur(m.housing_credit_pc),
      ctx((x) => x.housing_credit_pc, m.housing_credit_pc, fmt.eur))] : []),
  ].join('');
  $('#d-read').innerHTML = readList(m);
  $('#d-why').innerHTML = scoreWhy(m);
  const fb = $('#d-follow'); fb.textContent = FOLLOW.includes(dico) ? '★ A seguir' : '☆ Seguir'; fb.setAttribute('aria-pressed', FOLLOW.includes(dico));
  try { renderParTable(dico); } catch (e) { console.error('Falha nas freguesias:', e); }
  const s = [{ name: 'Preço', data: m.series.price, fmt: (v) => fmt.eur(v) + '/m²' }];
  if (m.series.price_real && m.series.price_real.length) s.push({ name: `Preço real (€ de ${qpt(m.hicp_period)})`, data: m.series.price_real, dashed: true, fmt: (v) => fmt.eur(v) + '/m²' });
  $('#d-chart-note').textContent = 'Preço: mediana de vendas dos últimos 12 meses, trimestral (eixo esquerdo)' + (m.series.price_real && m.series.price_real.length ? `; tracejado: o mesmo preço descontada a inflação, em € de ${qpt(m.hicp_period)}` : '') + '. Renda: mediana de novos contratos, anual (eixo direito, pontos).';
  const q4 = (p) => (p.length === 4 ? p + 'Q4' : p);
  if (m.series.rent.length) s.push({ name: 'Renda', data: m.series.rent.map(([p, v]) => [q4(p), v]), axis: 1, dots: true, fmt: (v) => fmt.eur2(v) + '/m²/mês' });
  $('#d-fc-wrap').hidden = !m.fc;
  $('#d-fc-note').textContent = m.fc ? `Estimativa e previsão calculadas em ${OL && OL.build_date ? OL.build_date : '—'} com dados do INE até ${qpt(OL && OL.sales ? OL.sales.origin : '')} (vendas) e ${OL && OL.sales && OL.sales.last_valuation ? OL.sales.last_valuation : '—'} (avaliação bancária). Ver "Perspetivas" para o erro no passado.` : '';
  try {
    const hasRent = s.some((x) => x.axis === 1);
    lineChart('chart-detail', 'Evolução', s, { dual: hasRent, names: hasRent ? ['Preço (€/m²)', 'Renda (€/m²/mês)'] : ['Preço (€/m²)'], notitle: true });
  } catch (e) { console.error('Falha no gráfico do detalhe:', e); }
  if (m.fc) try { fanChart('chart-fc', m); } catch (e) { console.error('Falha no gráfico da previsão:', e); }
  const eh = m.effort_hist || [];
  $('#d-eff-wrap').hidden = !eh.length;
  if (eh.length) {
    try {
      lineChart('chart-eff', 'Esforço', [
        ...(eh.some((r) => r[1] != null) ? [{ name: 'IRS de quem vive', data: eh.filter((r) => r[1] != null).map((r) => [qpt(r[0]), +(r[1] * 100).toFixed(1)]), fmt: (v) => fmt.n(v, 0) + '%' }] : []),
        ...(eh.some((r) => r[2] != null) ? [{ name: 'Salário de quem trabalha', data: eh.filter((r) => r[2] != null).map((r) => [qpt(r[0]), +(r[2] * 100).toFixed(1)]), fmt: (v) => fmt.n(v, 0) + '%' }] : []),
      ], { names: ['% do rendimento mensal'], notitle: true });
    } catch (e) { console.error('Falha no gráfico do esforço:', e); }
    const a = eh.find((r) => r[1] != null), b = [...eh].reverse().find((r) => r[1] != null);
    $('#d-eff-note').textContent = `Prestação de 90 m² ao preço mediano do concelho (90% a 30 anos, taxa média dos novos créditos de cada trimestre) em % do rendimento.${a && b ? ` Com o IRS: ${fmt.pct(a[1], 0)} em ${qpt(a[0])}, ${fmt.pct(b[1], 0)} em ${qpt(b[0])}.` : ''} O rendimento do último ano publicado repete-se até 2 anos.`;
  }
  $('#d-compare').textContent = compare.includes(dico) ? 'Remover da comparação' : 'Comparar';
  if (scroll) $('#detail').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
const COMPARE_ROWS = [
  ['price', 'Preço mediano', (m) => fmt.eur(m.price) + '/m²'],
  ['g1y', 'Variação 12 meses', (m) => fmt.pct(m.price_growth_1y)],
  ['g3y', 'Variação 3 anos', (m) => fmt.pct(m.price_growth_3y)],
  ['real', 'Variação 12m / 3 anos real', (m) => `${fmt.spct(m.price_growth_1y_real)} / ${fmt.spct(m.price_growth_3y_real)}`],
  ['rent', 'Renda (novos contratos)', (m) => (m.rent == null ? '—' : fmt.eur2(m.rent) + '/m²')],
  ['yield', 'Rendibilidade bruta', (m) => fmt.pct(m.gross_yield, 2)],
  ['p2r', 'Preço/renda (anos)', (m) => fmt.n(m.price_to_rent_years, 1)],
  ['p2i', 'Preço/rendimento (meses)', (m) => fmt.n(m.price_to_income_months, 1)],
  ['r2i', 'Renda/rendimento', (m) => (m.rent_to_income == null ? '—' : fmt.pct(m.rent_to_income, 1))],
  ['effort', 'Esforço de compra (prestação/rendimento)', (m) => (m.aff_effort == null ? '—' : `${fmt.pct(m.aff_effort, 0)} (${fmt.eur(m.aff_pay)}/mês)`)],
  ['buy_rent', 'Prestação vs renda da mesma casa', (m) => (m.aff_rent_home == null ? '—' : `${fmt.eur(m.aff_pay)} vs ${fmt.eur(m.aff_rent_home)}`)],
  ['rent_effort', 'Esforço de arrendar (renda/rendimento)', (m) => (m.aff_rent_effort == null ? '—' : `${fmt.pct(m.aff_rent_effort, 0)} (${fmt.eur(m.aff_rent_home)}/mês)`)],
  ['buy_rent', 'Valorização para comprar compensar', (m) => (m.aff_breakeven == null ? '—' : fmt.spct(m.aff_breakeven) + '/ano')],
  ['irs', 'Rendimento IRS (mediana, após imposto)', (m) => (m.irs_median == null ? '—' : `${fmt.eur(m.irs_median / 12)}/mês (${m.irs_year})`)],
  ['census', 'Vagos / 2.ª habitação (Censos 2021)', (m) => (m.vacant_share == null ? '—' : `${fmt.pct(m.vacant_share, 0)} / ${fmt.pct(m.secondary_share, 0)}`)],
  ['tourism_guests', 'Hóspedes 12 meses (variação; ocupação)', (m) => (m.guests_12m == null ? '—' : `${fmt.n(m.guests_12m, 0)} (${fmt.spct(m.guests_growth_1y, 0)}; ${fmt.pct(m.occupancy, 0)})`)],
  ['beds', 'Camas turísticas por 100 aloj. (AL / total)', (m) => (m.beds_per_100 == null ? '—' : `${fmt.n(m.al_beds_per_100, 1)} / ${fmt.n(m.beds_per_100, 1)}`)],
  ['stress', 'Esforço com subida de juros', (m) => (m.aff_effort_stress == null ? '—' : `${fmt.pct(m.aff_effort_stress, 0)} (+${fmt.n(AFF.shock, 0)} p.p.)`)],
  ['cycle', 'Ciclo preço–volume', (m) => esc(m.cycle_phase ? CYCLE_SHORT[m.cycle_phase] : '—')],
  ['val_gap', 'Avaliação vs preço pago', (m) => (m.val_gap == null ? '—' : `${fmt.spct(m.val_gap, 0)}${m.val_gap_chg != null ? ` (${m.val_gap_chg >= 0 ? '+' : '−'}${fmt.n(Math.abs(m.val_gap_chg) * 100, 1)} p.p.)` : ''}`)],
  ['migration', 'Saldo migratório', (m) => (m.migration_balance == null ? '—' : (m.migration_balance >= 0 ? '+' : '') + fmt.n(m.migration_balance, 0))],
  ['score_overall', 'Score global', (m) => fmt.n(m.score_overall)],
  ['nowcast', 'Estimativa hoje', (m) => (m.nowcast_price == null ? '—' : fmt.eur(m.nowcast_price) + '/m²')],
  ['fc12', 'Previsão 12 meses', (m) => (m.fc_growth_12m == null ? '—' : `${fmt.spct(m.fc_growth_12m)} (${fmt.eur(m.fc_price)})`)],
  ['rent_fc', 'Renda prevista', (m) => (m.rent_fc == null ? '—' : `${fmt.eur2(m.rent_fc)}/m² (${fmt.spct(m.rent_fc_growth)})`)],
  ['fv', 'Face ao valor justo', (m) => fmt.spct(m.fv_gap, 0)],
  ['typology', 'Tipologia', (m) => esc(m.typology_name || '—')],
  ['new_old', 'Novas / existentes (€/m²)', (m) => (m.price_new == null && m.price_existing == null ? '—' : `${fmt.eur(m.price_new)} / ${fmt.eur(m.price_existing)}`)],
  ['val_type', 'Apartamentos: avaliação e previsão', (m) => (m.val_apt == null ? '—' : `${fmt.eur(m.val_apt)} (${fmt.spct(m.apt_fc_growth_12m)})`)],
  ['val_type', 'Moradias: avaliação e previsão', (m) => (m.val_house == null ? '—' : `${fmt.eur(m.val_house)} (${fmt.spct(m.house_fc_growth_12m)})`)],
  ['rent_q', 'Renda 1.º–3.º quartil', (m) => (m.rent_q1 == null ? '—' : `${fmt.eur2(m.rent_q1)}–${fmt.eur2(m.rent_q3)}`)],
  ['foreign', 'Estrangeiros vs residentes', (m) => (m.foreign_premium == null ? '—' : `${fmt.spct(m.foreign_premium, 0)} (${fmt.eur(m.price_foreign)})`)],
  ['companies', 'Empresas vs famílias', (m) => (m.companies_premium == null ? '—' : `${fmt.spct(m.companies_premium, 0)} (${fmt.eur(m.price_companies)})`)],
  ['tipologia', 'T0-T1 / T2 / T3 / T4+ (€/m²)', (m) => [m.price_t01, m.price_t2, m.price_t3, m.price_t4].map(fmt.eur).join(' / ')],
  ['val_count', 'Avaliações bancárias (3 meses)', (m) => (m.val_count == null ? '—' : `${fmt.n(m.val_count, 0)} (${fmt.spct(m.val_count_growth_1y, 0)})`)],
  ['val_count', 'Avaliações: apartamentos / moradias', (m) => (m.val_count_apt == null && m.val_count_house == null ? '—'
    : `${fmt.n(m.val_count_apt, 0)} (${fmt.spct(m.val_count_apt_growth_1y, 0)}) / ${fmt.n(m.val_count_house, 0)} (${fmt.spct(m.val_count_house_growth_1y, 0)})`)],
  ['tourism', 'Dormidas por habitante', (m) => fmt.n(m.tourism_pc, 1)],
  ['credit_pc', 'Crédito habitação/hab.', (m) => fmt.eur(m.housing_credit_pc)],
];
let compareMetric = 'price';
const FOLLOW_KEY = 'imopt.follow.v1';
let FOLLOW = [];
try { FOLLOW = JSON.parse(localStorage.getItem(FOLLOW_KEY) || '[]').filter((d) => typeof d === 'string'); } catch { FOLLOW = []; }
function toggleFollow(d) {
  const i = FOLLOW.indexOf(d);
  if (i >= 0) FOLLOW.splice(i, 1); else FOLLOW.push(d);
  try { localStorage.setItem(FOLLOW_KEY, JSON.stringify(FOLLOW)); } catch { /* sem armazenamento */ }
  renderFollow();
  // atualiza o botão da ficha sem a redesenhar (select() mudaria para o separador Mercado)
  const fb = $('#d-follow');
  if (selected && fb) { fb.textContent = FOLLOW.includes(selected) ? '★ A seguir' : '☆ Seguir'; fb.setAttribute('aria-pressed', FOLLOW.includes(selected)); }
}
function renderFollow() {
  const list = FOLLOW.filter((d) => BY[d]);
  $('#follow-n').textContent = list.length ? ` (${list.length})` : '';
  if (!list.length) {
    $('#follow-body').innerHTML = '<p class="muted">Ainda não segues nenhum concelho. Escreve o nome acima ou, no separador Mercado, abre a ficha de um concelho (no mapa ou no ranking) e carrega em ☆ Seguir. Fica guardado só neste browser.</p>';
    return;
  }
  const row = (m) => `<tr><td>${lnk(m.dico, m.name)}</td><td>${fmt.eur(m.price)}</td><td>${fmt.spct(m.price_qoq)}</td><td>${fmt.pct(m.price_growth_1y)}</td>
    <td>${m.score_prev != null ? `${fmt.n(m.score_prev)} → ` : ''}${fmt.n(m.score_overall)} ${pill(m.band)}${m.band_prev && m.band_prev !== m.band ? ' <span class="muted">mudou</span>' : ''}</td>
    <td>${fmt.spct(m.fc_growth_12m)}</td><td>${fmt.pct(m.aff_effort, 0)}</td><td>${m.cycle_phase ? esc(CYCLE_SHORT[m.cycle_phase]) : '—'}</td>
    <td><a class="btn small" href="data/rss/${esc(m.dico)}.xml" title="Feed RSS de ${esc(m.name)}: avisa quando há dados novos">RSS</a> <button type="button" class="btn small" data-unfollow="${esc(m.dico)}" aria-label="Deixar de seguir ${esc(m.name)}">✕</button></td></tr>`;
  $('#follow-body').innerHTML = `<div class="table-wrap"><table class="ol-table"><thead><tr><th>Concelho</th><th>€/m²</th><th>Trimestre${CH ? ` (${qpt(CH.prev_period)}→${qpt(CH.period)})` : ''}</th><th>12 meses</th><th>Score</th><th>Previsão 12m</th><th>Esforço</th><th>Ciclo</th><th></th></tr></thead><tbody>${list.map((d) => row(BY[d])).join('')}</tbody></table></div>
    <p class="muted">RSS: copia a ligação e junta-a a um leitor de feeds ou app de notícias para seres avisado quando saírem preços, rendas, mudanças de faixa ou taxas de IMI novas desse concelho — sem conta nem e-mail.</p>`;
}
function renderCompare() {
  $('#compare').hidden = compare.length === 0;
  if (!compare.length) return;
  if (!SER) { ensureSeries().then(renderCompare); return; }
  $('#c-chips').innerHTML = compare.map((d) => `<span class="chip" data-d="${esc(d)}">${esc(BY[d].name)} ✕</span>`).join('');
  $('#c-hint').textContent = compare.length < 2
    ? 'Escolhe outro concelho (no mapa ou no ranking) e clica em "Comparar" para o juntar. Máximo 4.'
    : compare.length >= 4 ? 'Máximo de 4 concelhos atingido. Clica num concelho acima para o remover.' : 'Podes juntar mais concelhos (máximo 4).';
  const label = compareMetric === 'rent' ? 'Renda' : 'Preço';
  const has = (d) => new Map(BY[d].series[compareMetric]);
  const maps = compare.map((d) => [d, has(d)]);
  const periods = [...new Set(compare.flatMap((d) => BY[d].series[compareMetric].map((p) => p[0])))].sort();
  const base = periods.find((p) => maps.every(([, m]) => m.has(p)));   // 1.º período com dados em todos
  const series = maps.map(([d, m]) => ({
    name: BY[d].name,
    data: periods.filter((p) => base && p >= base).map((p) => [p, m.has(p) ? +((m.get(p) / m.get(base)) * 100).toFixed(2) : null]),
  }));
  $('#c-table').innerHTML = `<thead><tr><th style="text-align:left">Indicador</th>${compare.map((d) => `<th>${esc(BY[d].name)}</th>`).join('')}</tr></thead>` +
    `<tbody>${COMPARE_ROWS.map(([k, rlabel, f]) => `<tr><td style="text-align:left">${rlabel} ${info(k)}</td>${compare.map((d) => `<td>${f(BY[d])}</td>`).join('')}</tr>`).join('')}</tbody>`;
  // Isolado do resto: uma falha no gráfico (ex. biblioteca de gráficos bloqueada) não deve esconder a tabela acima.
  try {
    const fC = (v) => `${fmt.n(v, 0)} (${v >= 100 ? '+' : '−'}${fmt.n(Math.abs(v - 100), 1)}% desde a base)`;
    lineChart('chart-compare', label, series.map((x) => ({ ...x, fmt: fC })), { names: [base ? `${label}, base 100 em ${base}` : label], refs: [{ y: 100, label: 'base' }], notitle: true });
    if (!base) $('#chart-compare').innerHTML = `<p class="muted">Estes concelhos não têm nenhum período de ${label.toLowerCase()} em comum.</p>`;
  } catch (e) { console.error('Falha no gráfico de comparação:', e); }
}
function toggleCompare(d) {
  const i = compare.indexOf(d);
  if (i >= 0) compare.splice(i, 1); else if (compare.length < 4) compare.push(d);
  renderCompare();
  if (selected) select(selected, false);            // atualiza o texto do botão sem saltar para o detalhe
  if (compare.length) $('#compare').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ---------- backtest
const BT_MODELS = [
  ['score', 'Score nacional (painel)'], ['baseline_hpi_yoy', 'Só crescimento do HPI'], ['baseline_credit_gap', 'Só desvio crédito/PIB'],
];
function renderBacktest() {
  const body = $('#backtest-body');
  if (!BT) {
    body.innerHTML = '<p class="muted">Backtest ainda não gerado nesta build. Corre <code>python -m imopt backtest</code> (ver README).</p>';
    return;
  }
  $('#bt-generated').textContent = 'Gerado ' + BT.generated_at.slice(0, 10) + (BT.demo ? ' · dados sintéticos de demonstração' : '');
  const countryOpts = BT.countries.map((c) => `<option value="${esc(c.code)}">${esc(c.name)}${c.group === 'control' ? ' (controlo)' : ''}</option>`).join('');
  body.innerHTML = `
    <p id="bt-verdict" class="verdict"></p>
    <div class="row">
      <label>País <select id="bt-country" aria-label="País do backtest">${countryOpts}</select></label>
    </div>
    <div class="chart-cap"><span>Score vs. HPI real ${info('backtest_chart')}</span></div>
    <div id="chart-backtest" class="chart tall"></div>
    <div class="table-wrap"><table id="bt-table"></table></div>
    <p id="bt-robust" class="muted"></p>
    <p class="muted"><b>Limites deste backtest</b> ${info('backtest_intro')}</p>
    <ul id="bt-limits" class="read"></ul>`;
  $('#bt-verdict').textContent = BT.summary.verdict_pt;
  $('#bt-limits').innerHTML = BT.limits.map((l) => `<li>${esc(l)}</li>`).join('');
  const sel = $('#bt-country');
  if (BT.countries.some((c) => c.code === 'PT')) sel.value = 'PT';
  const drawChart = () => {
    try { renderBacktestChart(); } catch (e) {
      console.error('Falha no gráfico do backtest:', e);
      $('#chart-backtest').innerHTML = '<p class="muted">Não foi possível desenhar este gráfico.</p>';
    }
  };
  sel.addEventListener('change', drawChart);
  drawChart();          // isolado: uma falha no gráfico não deve esconder a tabela e os limites abaixo
  renderBacktestTable();
  renderBacktestRobustness();
}
function renderBacktestChart() {
  const cc = $('#bt-country').value, s = BT.series[cc];
  if (!s) return;
  const scoreSeries = { name: 'Score', data: s.period.map((p, i) => [p, s.score[i]]), fmt: (v) => fmt.n(v) };
  const hpiSeries = { name: 'HPI real', data: s.period.map((p, i) => [p, s.hpi_real[i]]), axis: 1, fmt: (v) => fmt.n(v, 1) };
  lineChart('chart-backtest', 'Backtest', [scoreSeries, hpiSeries],
    { dual: true, names: ['Score (0–100)', 'HPI real (2015 = 100)'], notitle: true, refs: [{ y: 70, label: 'limiar 70' }] });
}
function renderBacktestTable() {
  const m = BT.metrics.pooled;
  const panelThr = BT.params.thresholds.includes(70) ? 70 : BT.params.thresholds[0];
  const rows = BT_MODELS.map(([k, label]) => {
    const mm = m[k];
    if (!mm) return `<tr><td>${esc(label)}</td><td colspan="6" class="muted">sem dados</td></tr>`;
    const t = mm.thresholds[String(panelThr)];
    return `<tr><td>${esc(label)}</td><td>${fmt.n(mm.spearman_real_4q, 2)}</td><td>${fmt.n(mm.spearman_real_8q, 2)}</td>` +
      `<td>${fmt.n(mm.spearman_real_12q, 2)}</td><td>${fmt.n(mm.auc_drawdown, 2)}</td>` +
      `<td>${t && t.hit_rate != null ? fmt.pct(t.hit_rate) : '—'}</td><td>${t && t.false_alarm_rate != null ? fmt.pct(t.false_alarm_rate) : '—'}</td></tr>`;
  }).join('');
  $('#bt-table').innerHTML = '<thead><tr><th style="text-align:left">Modelo</th><th>Spearman 4T</th><th>Spearman 8T</th>' +
    `<th>Spearman 12T</th><th>AUC queda ${info('backtest_metrics')}</th><th>Acerto @${panelThr}</th><th>Falso alarme @${panelThr}</th></tr></thead><tbody>${rows}</tbody>`;
}
function renderBacktestRobustness() {
  const loo = Object.values(BT.metrics.leave_one_out).map((v) => v.auc_drawdown).filter((v) => v != null);
  const mh = BT.metrics.min_history_sensitivity || {};
  const mhVals = Object.values(mh).map((v) => v.auc_drawdown).filter((v) => v != null);
  const pt = BT.metrics.portugal_only && BT.metrics.portugal_only.score;
  const parts = [];
  if (loo.length > 1) parts.push(`Excluindo um país de cada vez, o AUC do score varia entre ${fmt.n(Math.min(...loo), 2)} e ${fmt.n(Math.max(...loo), 2)}.`);
  if (mhVals.length) parts.push(`Com um histórico mínimo diferente (${Object.keys(mh).join(' ou ')} trimestres, em vez de ${BT.params.min_history_quarters}), o AUC vai de ${fmt.n(Math.min(...mhVals), 2)} a ${fmt.n(Math.max(...mhVals), 2)}.`);
  if (pt) parts.push(`Só Portugal: Spearman a 12 trimestres (real) de ${fmt.n(pt.spearman_real_12q, 2)}, AUC de ${fmt.n(pt.auc_drawdown, 2)} — amostra pequena, um único episódio independente.`);
  $('#bt-robust').textContent = parts.join(' ');
}

// ---------- o que mudou
function renderChanges() {
  if (!CH) return;
  $('#changes').hidden = false;
  $('#changes-title').innerHTML = `O que mudou: ${qpt(CH.prev_period)} → ${qpt(CH.period)} ${info('changes')}`;
  const up = CH.band_changes.filter((c) => BAND_ORDER_JS[c.to] > BAND_ORDER_JS[c.from]);
  const down = CH.band_changes.filter((c) => BAND_ORDER_JS[c.to] < BAND_ORDER_JS[c.from]);
  const toRed = up.filter((c) => c.to === 'red');
  const band = (c) => `<li><span>${lnk(c.dico, c.name)}</span><span class="v">${pill(c.from)} → ${pill(c.to)} <span class="muted">${fmt.n(c.score_prev)} → ${fmt.n(c.score)}</span></span></li>`;
  const mv = (x, pct) => `<li><span>${lnk(x.dico, x.name)}</span><span class="v">${pct ? fmt.spct(x.value) : (x.value >= 0 ? '+' : '−') + fmt.n(Math.abs(x.value), 1)} <span class="muted">${pct ? `${fmt.eur(x.price)}/m²` : `${fmt.n(x.score_prev)} → ${fmt.n(x.score)}`}</span></span></li>`;
  const list = (title, items, f) => (items.length ? `<div><p class="muted"><b>${title}</b></p><ul class="ol-list">${items.map(f).join('')}</ul></div>` : '');
  $('#changes-body').innerHTML = `
    <p class="verdict">No concelho típico, o preço mediano variou <b>${fmt.spct(CH.median_qoq)}</b> num trimestre e subiu em ${Math.round(CH.share_up * 100)}% dos ${CH.n} concelhos.
      Concelhos em risco <b>Elevado</b>: ${CH.n_red_prev} → <b>${CH.n_red}</b>. ${CH.n_band_up} subiram de faixa e ${CH.n_band_down} desceram${toRed.length ? `; ${toRed.length} ${toRed.length === 1 ? 'entrou' : 'entraram'} em Elevado` : ''}.</p>
    <div class="ol-cols">${list('Entraram em Elevado', toRed.slice(0, 10), band)}${list('Desceram de faixa', down.slice(0, 10), band)}</div>
    <div class="ol-cols">${list('Maior subida de preço no trimestre', CH.price_up, (x) => mv(x, true))}${list('Maior descida de preço no trimestre', CH.price_down, (x) => mv(x, true))}</div>
    <div class="ol-cols">${list('Score que mais subiu', CH.score_up, (x) => mv(x, false))}${list('Score que mais desceu', CH.score_down, (x) => mv(x, false))}</div>
    <p class="muted">O preço do INE é uma mediana dos últimos 12 meses: a variação trimestral é suave e chega com atraso.${CH.min_volume ? ` As listas de preço e score só incluem concelhos com pelo menos ${CH.min_volume} avaliações bancárias em 3 meses (mercado com dimensão suficiente) e sem dados voláteis.` : ''} As mudanças de faixa incluem todos os concelhos. A renda é a mesma nos dois trimestres, por isso as mudanças de score vêm dos preços.</p>`;
}
const BAND_ORDER_JS = { green: 0, amber: 1, red: 2 };

// ---------- comprar casa: esforço e comprar ou arrendar
// Calculado no browser com os parâmetros escolhidos; não entra em nenhum score.
const AFF_KEY = 'imopt.afford.v1';
const OWN_COST = 0.013;     // IMI (~0,3%) + manutenção e seguros (~1%) por ano, em % do preço
const hasIrs = () => MUNIS.some((m) => m.irs_median != null);
const affBase = () => (AFF.base === 'irs' && hasIrs() ? 'irs' : 'wage');
const IRS_NOTE = 'O IRS é a mediana por pessoa que declara, incluindo pensionistas e tempo parcial: fica abaixo do salário médio, e o esforço sobe. Com um casal, escolhe 2.';
let PRUDENT = LIMIT.wage;
const incOf = (m) => (affBase() === 'irs' ? (m.irs_median != null ? m.irs_median / 12 : null) : m.income);
const incYear = (m) => (affBase() === 'irs' ? m.irs_year : (m.income_year ? String(m.income_year).slice(0, 4) : null));
const INC_TXT = {
  wage: { one: 'salário médio bruto de quem trabalha no concelho', many: (n) => `${n} salários médios brutos`, short: 'salário', basis: 'bruto' },
  irs: { one: 'rendimento mediano de quem vive no concelho (IRS, após imposto)', many: (n) => `${n} rendimentos medianos (IRS, após imposto)`, short: 'rendimento', basis: 'após IRS' },
};
const incTxt = () => INC_TXT[affBase()];
const AFF_FALLBACK_RATE = 3.5;
// taxa atual estimada: última taxa média dos novos créditos (BCE) + a parte da variação da Euribor que costuma passar
const rateTxt = (R) => `taxa média dos novos créditos à habitação em ${esc(R.mortgage_month)} (${fmt.n(R.mortgage_rate_now, 2)}%, BCE)${R.euribor_month !== R.mortgage_month ? ` + ${fmt.n(R.passthrough, 2)} × a variação da Euribor 12M até ${esc(R.euribor_month)} (${R.euribor_now - R.euribor_at_mortgage >= 0 ? '+' : '−'}${fmt.n(Math.abs(R.euribor_now - R.euribor_at_mortgage), 2)} p.p.): ${fmt.n(R.passthrough, 2)} é a parte da Euribor que tem passado para estas taxas nos últimos 3 anos, com muitos créditos a taxa mista ou fixa` : ''}`;
const affDefaults = () => ({ area: 90, down: 10, years: 30, rate: null, earners: 1, shock: 2, base: 'wage', use: 'hpp', young: false });
let AFF = affDefaults();
const affRateNow = () => (OL && OL.rates && OL.rates.rate_now != null ? +OL.rates.rate_now.toFixed(2) : AFF_FALLBACK_RATE);
const affRate = () => (AFF.rate != null ? AFF.rate : affRateNow());
function affordOf(m) {
  if (m.price == null) return {};
  const rate = affRate(), P = m.price * AFF.area, loan = P * (1 - AFF.down / 100);
  const i0 = incOf(m), pay = annuity(loan, rate, AFF.years), inc = i0 != null ? i0 * AFF.earners : null;
  const rentHome = m.rent != null ? m.rent * AFF.area : null;
  return {
    aff_home: P, aff_down: P - loan, aff_pay: pay,
    aff_effort: inc ? pay / inc : null,
    aff_pay_stress: annuity(loan, rate + AFF.shock, AFF.years),
    // regra do Banco de Portugal: prestação com a taxa +1,5 p.p. face ao rendimento (escala de cada rendimento: LIMIT)
    aff_bdp_effort: inc ? annuity(loan, rate + BDP.shock, AFF.years) / inc : null,
    ...(() => { const t = buyTaxes(P, loan, AFF.use, AFF.young, islands(m.dico)); return { aff_tax: t.total, aff_imt: t.imt, aff_is: t.isb + t.isl, aff_cash: P - loan + t.total }; })(),
    aff_effort_stress: inc ? annuity(loan, rate + AFF.shock, AFF.years) / inc : null,
    aff_years_salary: inc ? P / (inc * (affBase() === 'irs' ? 12 : 14)) : null,
    aff_inc: inc,
    aff_rent_home: rentHome,
    aff_pay_vs_rent: rentHome ? pay / rentHome - 1 : null,
    aff_rent_effort: rentHome && inc ? rentHome / inc : null,
    // custo de ser dono no 1.º ano (juros sobre o preço todo + IMI/manutenção) menos a renda poupada, em % do preço
    aff_breakeven: rentHome ? rate / 100 + OWN_COST - (rentHome * 12) / P : null,
  };
}
function applyAfford() {
  PRUDENT = LIMIT[affBase()];
  try { parishDerive(); } catch (e) { console.error('freguesias:', e); }
  MUNIS.forEach((m) => Object.assign(m, affordOf(m), { inv_ny: invNetYield(m) }));
  if (GEO) GEO.features.forEach((f) => {
    const m = BY[f.properties.dico];
    ['ef', 'br', 'rf', 'tg', 'al', 'vac', 'sec', 'ny', 'ru'].forEach((k) => { f.properties[k] = m ? METRIC_VAL[k](m) ?? null : null; });
  });
  if (MAP && MAP.getSource('c')) MAP.getSource('c').setData(GEO);
}
const breakevenTxt = (g) => (g == null ? '' : g <= 0
  ? 'comprar sai mais barato do que arrendar mesmo sem a casa valorizar'
  : `comprar só compensa se a casa valorizar mais de ${fmt.pct(g, 1)}/ano`);
// previsão do modelo para 12 meses face ao ponto de equilíbrio (só comparação; não é aconselhamento)
function fcRange(m) {
  const base = m.nowcast_price ?? m.price;
  if (m.fc_growth_12m == null || !base) return null;
  return { mid: m.fc_growth_12m, lo: m.fc_lo80 != null ? m.fc_lo80 / base - 1 : null, hi: m.fc_hi80 != null ? m.fc_hi80 / base - 1 : null };
}
function fcBeShort(m) {
  const r = fcRange(m);
  return r && m.aff_breakeven != null ? ` · previsão 12m ${fmt.spct(r.mid)} vs equilíbrio ${fmt.spct(m.aff_breakeven)}` : '';
}
function fcBeTxt(m) {
  const r = fcRange(m), be = m.aff_breakeven;
  if (!r || be == null) return '';
  const where = r.lo != null && r.lo > be ? 'mesmo o limite de baixo do intervalo fica acima do ponto de equilíbrio'
    : r.hi != null && r.hi < be ? 'mesmo o limite de cima do intervalo fica abaixo do ponto de equilíbrio'
      : 'o ponto de equilíbrio cai dentro do intervalo, por isso a previsão não decide';
  return ` Previsão do modelo para o preço em 12 meses: ${fmt.spct(r.mid)}${r.lo != null ? ` (80%: ${fmt.spct(r.lo)} a ${fmt.spct(r.hi)})` : ''}, face a um ponto de equilíbrio de ${fmt.spct(be)}/ano — ${where}. Uma previsão a 12 meses não diz nada sobre os anos seguintes e não é aconselhamento.`;
}
function affReadTxt(m) {
  const e = m.aff_effort, who = AFF.earners > 1 ? 'de ' + incTxt().many(AFF.earners) : 'do ' + incTxt().one;
  let t = `Comprar ${AFF.area} m² ao preço mediano custa ${fmt.eur(m.aff_home)}; com ${AFF.down}% de entrada (${fmt.eur(m.aff_down)}) e crédito a ${AFF.years} anos a ${fmt.n(affRate(), 2)}%, a prestação é ${fmt.eur(m.aff_pay)}/mês`;
  if (e != null) t += ` — ${fmt.pct(e, 0)} ${who} (${incYear(m) || 'n/d'}: ${fmt.eur(m.aff_inc)}/mês)${m.aff_bdp_effort > PRUDENT ? `; com a taxa +${fmt.n(BDP.shock, 1)} p.p. do teste do Banco de Portugal, passa de ~${fmt.pct(PRUDENT, 0)}, o equivalente aproximado ao limite de 45% do rendimento líquido` : ''}`;
  t += '.';
  if (m.aff_tax != null) t += ` Impostos na compra: ${fmt.eur(m.aff_tax)} (IMT ${fmt.eur(m.aff_imt)} e Imposto do Selo ${fmt.eur(m.aff_is)}${islands(m.dico) ? '; escalões das regiões autónomas' : ''}); à cabeça, com a entrada: ${fmt.eur(m.aff_cash)}.`;
  if (m.aff_rent_home != null) t += ` Arrendar a mesma casa custa cerca de ${fmt.eur(m.aff_rent_home)}/mês (novos contratos): a prestação fica ${fmt.spct(m.aff_pay_vs_rent, 0)} face à renda, e ${breakevenTxt(m.aff_breakeven)} (já contando juros, IMI e manutenção; sem IMT e escritura). A renda leva ${fmt.pct(m.aff_rent_effort, 0)} do mesmo rendimento.${fcBeTxt(m)}`;
  return t;
}
function affLoad() {
  try {
    const v = JSON.parse(localStorage.getItem(AFF_KEY) || 'null');
    if (v && typeof v === 'object') AFF = { ...affDefaults(), ...v };
  } catch { AFF = affDefaults(); }
}
function affSave() { try { localStorage.setItem(AFF_KEY, JSON.stringify(AFF)); } catch { /* sem armazenamento: não faz mal */ } }
function affForm() {
  const f = $('#aff-form');
  f.base.value = affBase(); f.base.closest('label').hidden = !hasIrs();
  f.area.value = AFF.area; f.down.value = AFF.down; f.years.value = AFF.years; f.earners.value = AFF.earners; f.shock.value = AFF.shock;
  f.use.value = AFF.use === 'sec' ? 'sec' : 'hpp'; f.young.checked = !!AFF.young;
  f.rate.value = affRate().toFixed(2);
  const R = OL && OL.rates;
  $('#aff-rate-note').innerHTML = R && R.rate_now != null
    ? (R.passthrough != null ? `Taxa atual estimada: ${fmt.n(R.rate_now, 2)}% = ${rateTxt(R)}.`
      : `Taxa atual: ${fmt.n(R.rate_now, 2)}% = Euribor 12M de ${esc(R.euribor_month)} (${fmt.n(R.euribor_now, 2)}%) + ${fmt.n(R.spread, 2)} p.p.${R.spread_source && R.spread_source !== 'assumed' ? ` (diferença observada nos novos créditos à habitação, ${esc(R.spread_source)}${R.mortgage_rate_now != null ? `, quando a taxa média foi ${fmt.n(R.mortgage_rate_now, 2)}%` : ''})` : ' (margem assumida)'}.`)
    : `Sem taxa atual nesta build: usa-se ${fmt.n(AFF_FALLBACK_RATE, 1)}%.`;
}
function affReadForm() {
  const f = $('#aff-form'), num = (el, lo, hi, d) => { const v = parseFloat(String(el.value).replace(',', '.')); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
  const def = affDefaults();
  AFF.area = Math.round(num(f.area, 20, 400, def.area));
  AFF.down = num(f.down, 0, 90, def.down);
  AFF.years = Math.round(num(f.years, 5, 40, def.years));
  AFF.earners = f.earners.value === '2' ? 2 : 1;
  AFF.base = f.base.value === 'irs' ? 'irs' : 'wage';
  AFF.shock = num(f.shock, 0, 5, def.shock);
  AFF.use = f.use.value === 'sec' ? 'sec' : 'hpp';
  AFF.young = f.young.checked && AFF.use === 'hpp';
  const r = num(f.rate, 0, 15, affRateNow());
  AFF.rate = Math.abs(r - affRateNow()) < 0.005 ? null : r;      // igual à atual: segue a taxa das próximas builds
}
function renderAfford() {
  const body = $('#aff-body');
  const ok = MUNIS.filter((m) => m.aff_effort != null);
  if (!ok.length) { body.innerHTML = '<p class="muted">Sem preços e rendimentos suficientes nesta build.</p>'; return; }
  const P = median(col((x) => x.price)), payTyp = annuity(P * AFF.area * (1 - AFF.down / 100), affRate(), AFF.years);
  const eMed = median(ok.map((m) => m.aff_effort)), over = ok.filter((m) => m.aff_bdp_effort > PRUDENT).length;
  const loanT = P * AFF.area * (1 - AFF.down / 100), taxT = buyTaxes(P * AFF.area, loanT, AFF.use, AFF.young);
  const ltvMax = BDP.ltv[AFF.use], yMax = AFF.young ? BDP.years.young : BDP.years.other;
  const rules = [AFF.down / 100 < 1 - ltvMax - 1e-9 ? `a entrada de ${fmt.n(AFF.down, 0)}% fica abaixo do mínimo de ${fmt.n((1 - ltvMax) * 100, 0)}% (o Banco de Portugal limita o crédito a ${fmt.n(ltvMax * 100, 0)}% do valor ${AFF.use === 'hpp' ? 'na habitação própria e permanente' : 'fora da habitação própria e permanente'}${AFF.use === 'hpp' && AFF.young ? '; com a garantia pública para jovens, o banco pode financiar mais' : ''})` : null,
    AFF.years > yMax ? `o prazo de ${AFF.years} anos passa do máximo de ${yMax} anos ${AFF.young ? 'até aos 35 anos de idade' : 'para quem tem mais de 35 anos'}` : null].filter(Boolean);
  const overS = ok.filter((m) => m.aff_effort_stress > PRUDENT).length, payS = annuity(P * AFF.area * (1 - AFF.down / 100), affRate() + AFF.shock, AFF.years);
  const wr = MUNIS.filter((m) => m.aff_pay_vs_rent != null), cheaper = wr.filter((m) => m.aff_pay_vs_rent < 0).length;
  const rfOk = MUNIS.filter((m) => m.aff_rent_effort != null), rfMed = median(rfOk.map((m) => m.aff_rent_effort)), rfOver = rfOk.filter((m) => m.aff_rent_effort > 0.4).length;
  const be = median(wr.map((m) => m.aff_breakeven)), beNeg = wr.filter((m) => m.aff_breakeven <= 0).length;
  // listas só com mercado suficiente (como em "O que mudou"): sem dados voláteis e com >= 20 avaliações em 3 meses
  const hasVol = MUNIS.filter((m) => m.val_count != null).length >= 10;
  const stable = (arr) => arr.filter((m) => !m.volatile && (!hasVol || (m.val_count ?? 0) >= 20));
  const top = (arr, k, asc, n = 10) => stable(arr).sort((a, b) => (a[k] - b[k]) * (asc ? 1 : -1)).slice(0, n);
  const itE = (m) => `<li><span>${lnk(m.dico, m.name)}</span><span class="v">${fmt.pct(m.aff_effort, 0)} <span class="muted">${fmt.eur(m.aff_pay)}/mês · ${incTxt().short} ${fmt.eur(m.aff_inc)}</span></span></li>`;
  const itR = (m) => `<li><span>${lnk(m.dico, m.name)}</span><span class="v">${fmt.spct(m.aff_pay_vs_rent, 0)} <span class="muted">${fmt.eur(m.aff_pay)} vs ${fmt.eur(m.aff_rent_home)} · ${m.aff_breakeven <= 0 ? 'compensa sem valorizar' : `precisa de ${fmt.spct(m.aff_breakeven)}/ano`}</span></span></li>`;
  const who = AFF.earners > 1 ? 'de ' + incTxt().many(AFF.earners) : 'do ' + incTxt().one;
  body.innerHTML = `
    <p class="verdict">No concelho típico (${fmt.eur(P)}/m²), ${AFF.area} m² custam <b>${fmt.eur(P * AFF.area)}</b>: com ${fmt.n(AFF.down, 0)}% de entrada e ${AFF.years} anos a ${fmt.n(affRate(), 2)}%, a prestação é <b>${fmt.eur(payTyp)}/mês</b>.
      A prestação leva, a meio dos concelhos, <b>${fmt.pct(eMed, 0)}</b> ${who}. <b>Regra do Banco de Portugal</b> ${info('bdp')}: com a taxa +${fmt.n(BDP.shock, 1)} p.p., a prestação não deve passar de 45% do rendimento líquido (desde agosto de 2026; ≈ ${fmt.pct(PRUDENT, 0)} na escala do ${incTxt().short}) — em <b>${over} de ${ok.length}</b> concelhos passa.${rules.length ? ` ⚠ Com estes valores, ${rules.join('; e ')}.` : ''}
      <b>Impostos na compra</b> ${info('imt')} (concelho típico, ${AFF.use === 'hpp' ? 'habitação própria e permanente' : '2.ª habitação ou para arrendar'}${AFF.young ? ', jovem até 35 anos' : ''}): IMT ${fmt.eur(taxT.imt)} + Imposto do Selo ${fmt.eur(taxT.isb)} na compra e ${fmt.eur(taxT.isl)} no crédito = <b>${fmt.eur(taxT.total)}</b>; com a entrada, precisas de <b>${fmt.eur(P * AFF.area - loanT + taxT.total)}</b> à cabeça (sem escritura, registos e comissões; tabelas de ${TAX_YEAR}${taxTablesStale() ? ` — ⚠ já estamos em ${new Date().getFullYear()}: os escalões do IMT e as regras do Banco de Portugal podem ter mudado` : ''}).
      <b>Teste de juros</b> ${info('stress')}: com a taxa ${fmt.n(AFF.shock, 1)} p.p. acima (${fmt.n(affRate() + AFF.shock, 2)}%), a mesma prestação típica passa para <b>${fmt.eur(payS)}</b> (${fmt.spct(payS / payTyp - 1, 0)}) e ${overS} concelhos ficam acima de ${fmt.pct(PRUDENT, 0)}.
      ${wr.length ? `Nos ${wr.length} concelhos com renda publicada, a prestação é mais baixa do que a renda da mesma casa em <b>${cheaper}</b>; contando juros, IMI e manutenção, ${be <= 0 ? 'no concelho típico comprar sai mais barato do que arrendar mesmo sem a casa valorizar' : `no concelho típico comprar só sai mais barato do que arrendar se a casa valorizar mais de <b>${fmt.pct(be, 1)}/ano</b>`} — em <b>${beNeg} dos ${wr.length}</b> compensa mesmo sem valorizar.` : ''}
      ${rfOk.length ? ` <b>Arrendar</b> ${info('rent_effort')} a mesma casa leva, a meio dos concelhos, <b>${fmt.pct(rfMed, 0)}</b> ${AFF.earners > 1 ? 'dos rendimentos' : 'do ' + incTxt().short}; em ${rfOver} de ${rfOk.length} passa de 40%.` : ''}</p>
    <div class="ol-cols">
      <div><p class="muted"><b>Menor esforço</b> (prestação ÷ ${incTxt().short})</p><ul class="ol-list wrap-list">${top(ok, 'aff_effort', true).map(itE).join('')}</ul></div>
      <div><p class="muted"><b>Maior esforço</b></p><ul class="ol-list wrap-list">${top(ok, 'aff_effort', false).map(itE).join('')}</ul></div>
    </div>
    ${wr.length ? `<div class="ol-cols">
      <div><p class="muted"><b>Prestação mais abaixo da renda</b> ${info('buy_rent')}</p><ul class="ol-list wrap-list">${top(wr, 'aff_pay_vs_rent', true).map(itR).join('')}</ul></div>
      <div><p class="muted"><b>Prestação mais acima da renda</b></p><ul class="ol-list wrap-list">${top(wr, 'aff_pay_vs_rent', false).map(itR).join('')}</ul></div>
    </div>` : ''}
    <p class="aff-map"><button type="button" class="btn" data-m="ef">Ver esforço no mapa</button> <button type="button" class="btn" data-m="br">Ver prestação vs renda no mapa</button></p>
    <ul class="read muted">
      <li>Preço: mediana de todas as vendas do concelho (INE, 12 meses), casas grandes e pequenas, novas e usadas. A casa que procuras pode custar bem mais ou menos por m².</li>
      ${affBase() === 'irs'
        ? `<li>Rendimento: mediana do rendimento bruto declarado no IRS, após imposto, por pessoa que declara, no concelho onde vive (INE/AT, ${esc(String((ok.find((m) => m.irs_year) || {}).irs_year || 'ano n/d'))}), anual ÷ 12. Inclui pensões e outros rendimentos; não desconta a Segurança Social. ${IRS_NOTE} É de há cerca de 2 anos: com os rendimentos a subir, o esforço real é um pouco menor. Corrige o problema dos concelhos-dormitório (conta quem lá vive). Os anos de rendimento usam o valor anual.</li>`
        : `<li>Salário: ganho médio mensal bruto por trabalhador por conta de outrem (INE, ${esc(String((ok.find((m) => m.income_year) || {}).income_year || '').slice(0, 4) || 'ano n/d')}), não o rendimento líquido nem o do agregado. É o salário de quem trabalha no concelho, não de quem lá vive: nos concelhos-dormitório (por exemplo à volta de Lisboa) muitos residentes ganham mais noutro concelho, e o esforço aparece exagerado.${hasIrs() ? ' Escolhe "IRS de quem vive" para ver o rendimento de quem lá mora (mais baixo, por ser mediano e incluir pensionistas).' : ''} Os anos de salário usam 14 meses.</li>`}
      <li>Renda: mediana de novos contratos (€/m²) × a mesma área. A prestação inclui amortização, que é poupança: por isso o ponto de equilíbrio é a medida mais justa. Nos concelhos baratos do interior, muitas casas vendidas são antigas ou precisam de obras, enquanto as arrendadas estão prontas a habitar: aí comprar parece mais vantajoso do que é.</li>
      <li>IMT e Imposto do Selo: tabelas de ${TAX_YEAR}, sobre o preço; o valor típico acima usa as do continente e a ficha de cada concelho dos Açores e da Madeira usa as das regiões autónomas (escalões 25% mais altos). Fora das contas: escritura, registos e comissões, seguros obrigatórios do crédito e mudanças de taxa ao longo do empréstimo. As listas só incluem concelhos sem dados voláteis${hasVol ? ' e com pelo menos 20 avaliações bancárias em 3 meses' : ''}.</li>
    </ul>`;
}
function initAfford() {
  affLoad(); affForm(); applyAfford(); renderAfford();
  const update = () => {
    affReadForm(); affSave(); applyAfford(); renderAfford();
    try { renderTable(); } catch (e) { console.error(e); }
    if (['ef', 'br', 'rf'].includes($('#metric').value) || (LEVEL === 'f' && $('#metric-f').value === 'f_ef')) updateMetric();
    renderFollow();
    if (selected) select(selected, false);
    if (compare.length) renderCompare();
  };
  $('#aff-form').addEventListener('change', update);
  $('#aff-form').addEventListener('submit', (e) => { e.preventDefault(); update(); });
  $('#aff-reset').addEventListener('click', () => { AFF = affDefaults(); affForm(); update(); });
  $('#aff-body').addEventListener('click', (e) => {
    const a = e.target.closest('a[data-d]'); if (a) { e.preventDefault(); select(a.dataset.d); return; }
    const b = e.target.closest('[data-m]');
    if (b) { if (LEVEL !== 'c') setLevel('c'); $('#metric').value = b.dataset.m; updateMetric(); goTo('mapsec'); }
  });
}

// ---------- perspetivas
function freshChart(id) {
  const el = document.getElementById(id);
  const prev = echarts.getInstanceByDom(el);
  if (prev) prev.dispose();
  el.innerHTML = '';
  charts[id] = echarts.init(el);
  return charts[id];
}
function barChart(id, cats, series, f, titles) {
  const txt = css('--muted'), line = css('--line');
  freshChart(id).setOption({
    animation: false,
    grid: { left: 8, right: 12, top: 34, bottom: 8, containLabel: true },
    legend: { top: 0, right: 0, textStyle: { color: txt } },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, confine: true,
      formatter: (ps) => `<b>${esc((titles || {})[ps[0].axisValue] || ps[0].axisValue)}</b><br>` +
        ps.map((p) => `${p.marker} ${esc(p.seriesName)}: <b>${esc(f(p.value))}</b>`).join('<br>') },
    xAxis: { type: 'category', data: cats, axisLabel: { color: txt, interval: 0, fontSize: 11 }, axisLine: { lineStyle: { color: line } } },
    yAxis: { type: 'value', axisLabel: { color: txt, formatter: (v) => f(v) }, splitLine: { lineStyle: { color: line } } },
    series: series.map((s) => ({ name: s.name, type: 'bar', barMaxWidth: 24, barGap: '15%', itemStyle: { color: s.color },
      data: s.data.map((v) => ({ value: v, itemStyle: { borderRadius: v < 0 ? [0, 0, 4, 4] : [4, 4, 0, 0] } })) })),
  }, true);
}
function regimesChart(id, R) {
  const txt = css('--muted'), line = css('--line'), s1 = css('--s1'), s2 = css('--s2');
  const segs = R.segments.map((sg, i) => {
    const pts = R.fit.filter((x) => x[2] === i).map((x) => [x[0], x[1]]);
    const mid = pts[Math.floor(pts.length / 2)];
    return { name: 'Tendência por fase', type: 'line', data: pts, symbol: 'none', lineStyle: { width: 2, type: 'dashed', color: s2 }, itemStyle: { color: s2 },
      markPoint: { symbol: 'circle', symbolSize: 1, itemStyle: { color: 'transparent' },
        label: { show: true, position: 'top', offset: [-14, -12], color: txt, fontSize: 11, formatter: `${fmt.spct(sg.growth_ann, 1)}/ano` }, data: [{ coord: mid }] } };
  });
  freshChart(id).setOption({
    animation: false,
    grid: { left: 46, right: 12, top: 34, bottom: 24 },
    legend: { top: 0, right: 0, textStyle: { color: txt }, data: ['HPI nominal', 'Tendência por fase'] },
    tooltip: { trigger: 'axis', confine: true, formatter: (ps) => {
      const p = ps[0].axisValue, v = R.series.find((x) => x[0] === p);
      const sg = R.segments.find((s) => s.start <= p && p <= s.end);
      return `<b>${esc(qpt(p))}</b><br>HPI: <b>${v ? fmt.n(v[1], 1) : '—'}</b>` + (sg ? `<br>Fase ${esc(qpt(sg.start))}–${esc(qpt(sg.end))}: ${fmt.spct(sg.growth_ann)}/ano` : '');
    } },
    xAxis: { type: 'category', data: R.series.map((x) => x[0]), axisLabel: { color: txt, formatter: qpt }, axisLine: { lineStyle: { color: line } } },
    yAxis: { type: 'value', scale: true, axisLabel: { color: txt }, splitLine: { lineStyle: { color: line } } },
    series: [{ name: 'HPI nominal', type: 'line', data: R.series, symbol: 'none', lineStyle: { width: 2, color: s1 }, itemStyle: { color: s1 } }, ...segs],
  }, true);
}
const lnk = (d, name) => `<a href="#" class="lnk" data-d="${esc(d)}">${esc(name)}</a>`;
const pp = (v) => (v == null ? '—' : fmt.n(v * 100, 1) + ' p.p.');
function olSales(S) {
  const nowG = median(col((x) => (x.nowcast_price != null && x.price ? x.nowcast_price / x.price - 1 : null)));
  const intro = [];
  if (S.nowcast_period && nowG != null) {
    intro.push(`<b>Hoje (${qpt(S.nowcast_period)}):</b> no concelho típico, o preço estimado está ${fmt.spct(nowG)} acima do último valor publicado pelo INE (${qpt(S.origin)}) — estimativa feita com a avaliação bancária até ${esc(S.last_valuation)}.`);
  }
  if (S.median_growth_12m != null) {
    intro.push(`<b>Próximos 12 meses (até ${qpt(S.target_period)}):</b> previsão central mediana de ${fmt.spct(S.median_growth_12m)}; metade dos concelhos entre ${fmt.spct(S.p25_growth_12m)} e ${fmt.spct(S.p75_growth_12m)}; ${Math.round(S.share_up * 100)}% com subida prevista.`);
  }
  const regions = (S.by_region || []).map((r) => `<tr><td>${esc(r.name)}</td><td>${r.n}</td><td>${fmt.spct(r.median)}</td><td>${fmt.spct(r.p25)} a ${fmt.spct(r.p75)}</td></tr>`).join('');
  const ok = MUNIS.filter((m) => m.fc_growth_12m != null && !m.volatile);
  const item = (m) => `<li><span>${lnk(m.dico, m.name)}</span><span class="v">${fmt.spct(m.fc_growth_12m)} <span class="muted">${m.fc_lo80 != null ? `(${fmt.eur(m.fc_lo80)}–${fmt.eur(m.fc_hi80)})` : ''}</span></span></li>`;
  const top = ok.slice().sort((a, b) => b.fc_growth_12m - a.fc_growth_12m).slice(0, 8).map(item).join('');
  const bottom = ok.slice().sort((a, b) => a.fc_growth_12m - b.fc_growth_12m).slice(0, 8).map(item).join('');
  const bt = S.backtest || {};
  const rows = (S.horizons || []).filter((h) => bt[String(h.h)]).map((h) => {
    const m = bt[String(h.h)], nv = m.best_naive;
    const tag = h.h === S.h_now ? ' · <b>hoje</b>' : String(h.period) === String(S.target_period) ? ' · <b>12 meses</b>' : '';
    const cov = m.coverage80 == null ? '—' : fmt.pct(m.coverage80, 0);
    return `<tr><td>${qpt(h.period)} (${h.h} trim.)${tag}</td><td><b>${pp(m.mae_model)}</b></td><td>${pp(m.mae_rw)}</td><td>${pp(m.mae_drift)}</td>` +
      `<td>${pp(m.mdae_model)} / ${pp(m['mdae_' + nv])}</td><td>${m.skill == null ? '—' : fmt.spct(m.skill, 0)}</td><td>${cov}</td></tr>`;
  }).join('');
  const coefs = (S.coefficients || []).slice(0, 4).map((c) => `${esc(c.label)} (${c.coef_std >= 0 ? 'quanto maior, mais subida' : 'quanto maior, menos subida'})`);
  return `<p class="verdict">${intro.join('<br>')}</p>
    <h3>Preço de venda: estimativa para hoje e próximos 12 meses ${info('fc12')}</h3>
    <div class="table-wrap"><table class="ol-table"><thead><tr><th>Região</th><th>Concelhos</th><th>Previsão mediana 12m</th><th>Metade dos concelhos entre</th></tr></thead><tbody>${regions}</tbody></table></div>
    <div class="ol-cols">
      <div><p class="muted"><b>Maior subida prevista</b> (intervalo de 80% em €/m²)</p><ul class="ol-list">${top}</ul></div>
      <div><p class="muted"><b>Menor subida prevista</b> (intervalo de 80% em €/m²)</p><ul class="ol-list">${bottom}</ul></div>
    </div>
    <p class="muted">Excluídos das listas os concelhos com dados voláteis (⚠). Clica num concelho para ver o leque da previsão.${coefs.length ? ` O que mais pesa na previsão, mantendo o resto igual: ${coefs.join('; ')}.` : ''}</p>
    <h3>Como se saiu no passado ${info('ol_backtest')}</h3>
    <div class="table-wrap"><table class="ol-table"><thead><tr><th>Alvo</th><th>Erro médio: modelo</th><th>«Fica igual»</th><th>«Continua o ritmo»</th><th>Concelho típico: modelo / ingénua</th><th>Menos erro</th><th>Cobertura 80%</th></tr></thead><tbody>${rows}</tbody></table></div>
    ${S.verdict_nowcast_pt ? `<p>${esc(S.verdict_nowcast_pt)}</p>` : ''}<p>${esc(S.verdict_pt)}</p>`;
}
function olTracking(T) {
  const d = (s) => (s ? s.split('-').reverse().join('/') : '—');
  const head = `<h3>Previsões anteriores vs realidade ${info('tracking')}</h3>`;
  if (!T.n_evaluated) {
    const next = (T.next_targets || []).map(qpt).join(' e ');
    return `${head}<p>Arquivo iniciado a ${d(T.first_issued)}: ${T.n_archived} previsões guardadas (${T.n_vintages} ${T.n_vintages === 1 ? 'conjunto' : 'conjuntos'} de dados), à espera dos valores reais.${next ? ` A primeira avaliação aparece quando o INE publicar ${next}.` : ''}</p>`;
  }
  const row = (label, m) => `<tr><td>${label}</td><td>${m.n_vintages}</td><td>${m.n}</td><td><b>${pp(m.mae_model)}</b></td><td>${pp(m.mae_naive)}</td>` +
    `<td>${m.skill == null ? '—' : fmt.spct(m.skill, 0)}</td><td>${fmt.pct(m.coverage80, 0)}</td><td>${fmt.spct(m.bias)}</td></tr>`;
  const rows = (T.sales || []).map((m) => row(`Venda, ${m.h} trim. à frente <span class="muted">(${m.targets.map(qpt).join(', ')})</span>`, m)).join('') +
    (T.rent ? row(`Renda, 1 ano <span class="muted">(${T.rent.targets.join(', ')})</span>`, T.rent) : '');
  const all = (T.sales || []);
  const n = all.reduce((a, m) => a + m.n, 0);
  const cov = n ? all.reduce((a, m) => a + m.coverage80 * m.n, 0) / n : null;
  const small = all.reduce((a, m) => Math.max(a, m.n_vintages), 0) < 4;
  return `${head}<p>${n} previsões de preço já confrontadas com o valor publicado pelo INE; o intervalo de 80% conteve o valor real em ${fmt.pct(cov, 0)} dos casos (o esperado é ~80%). ${T.n_pending} previsões ainda à espera de dados.${small ? ' <b>Amostra ainda pequena</b>: poucos conjuntos de dados, todos sob a mesma conjuntura nacional — não tire conclusões fortes.' : ''}</p>
    <div class="table-wrap"><table class="ol-table"><thead><tr><th>Previsão</th><th>Conjuntos de dados</th><th>Casos</th><th>Erro médio: modelo</th><th>«Fica igual»</th><th>Menos erro</th><th>Cobertura 80%</th><th>Enviesamento</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="muted">Enviesamento positivo = previsões acima do valor real. No detalhe de cada concelho, o leque mostra as previsões passadas (pontos laranja) ao lado do valor publicado.</p>`;
}
function olTypes(A, H) {
  const rows = [['Apartamentos', A, 'apt_fc_growth_12m', 'val_apt'], ['Moradias', H, 'house_fc_growth_12m', 'val_house']].filter(([, S]) => S && S.n_concelhos);
  if (!rows.length) return '';
  const tr = rows.map(([label, S, gk, vk]) => {
    const m = (S.backtest || {})[String(S.horizons[S.horizons.length - 1].h)] || {};
    const vals = col((x) => x[vk]);
    return `<tr><td>${label}</td><td>${S.n_concelhos}</td><td>${fmt.eur(median(vals))}</td><td><b>${fmt.spct(S.median_growth_12m)}</b></td>` +
      `<td>${fmt.spct(S.p25_growth_12m)} a ${fmt.spct(S.p75_growth_12m)}</td><td>${m.n_origins ?? '—'}</td>` +
      `<td>${m.skill == null ? '—' : fmt.spct(m.skill, 0)}</td><td>${m.coverage80 == null ? '—' : fmt.pct(m.coverage80, 0)}</td></tr>`;
  }).join('');
  const S0 = rows[0][1];
  return `<h3>Apartamentos e moradias ${info('val_type')}</h3>
    <p>Previsão a 12 meses (até ${qpt(S0.target_period)}) da avaliação bancária por tipo de casa. Usa 15 anos de dados mensais (desde 2011, crise incluída), por isso o backtest é muito mais longo do que o das vendas.</p>
    <div class="table-wrap"><table class="ol-table"><thead><tr><th>Tipo</th><th>Concelhos</th><th>Avaliação mediana (€/m²)</th><th>Previsão mediana 12m</th><th>Metade dos concelhos entre</th><th>Origens no backtest</th><th>Menos erro que a melhor regra ingénua</th><th>Cobertura 80%</th></tr></thead><tbody>${tr}</tbody></table></div>
    ${rows.map(([label, S]) => `<p><b>${label}:</b> ${esc(S.verdict_pt)}</p>`).join('')}`;
}
function olDemand(D) {
  const parts = [];
  if (D.volume) {
    const v = D.volume;
    const bt = v.by_type || {};
    const types = [['apartamentos', bt.apartments], ['moradias', bt.houses]].filter(([, x]) => x)
      .map(([k, x]) => `${k} ${fmt.n(x.total, 0)} (${fmt.spct(x.total_growth_1y, 0)}; caiu em ${Math.round(x.share_falling * 100)}% dos concelhos)`);
    parts.push(`<p><b>Volume ${info('val_count')}:</b> ${fmt.n(v.total, 0)} avaliações bancárias nos últimos 3 meses nos ${v.n} concelhos com dados, ${fmt.spct(v.total_growth_1y, 0)} face a um ano antes; o volume caiu em ${Math.round(v.share_falling * 100)}% dos concelhos (variação mediana ${fmt.spct(v.median_growth_1y, 0)}). ${v.share_falling > 0.6 && v.total_growth_1y < -0.1 ? 'Queda generalizada — historicamente um sinal de arrefecimento que costuma chegar antes dos preços.' : v.total_growth_1y > 0 ? 'Sem sinal de arrefecimento pelo lado do volume.' : 'Ligeiro abrandamento do volume; a acompanhar.'}${types.length ? ` Por tipo: ${types.join('; ')}.` : ''}</p>`);
  }
  if (D.foreign) {
    const f = D.foreign;
    const item = (x) => `<li><span>${lnk(x.dico, x.name)}</span><span class="v">${fmt.spct(x.premium, 0)} <span class="muted">${fmt.eur(x.price_foreign)} vs ${fmt.eur(x.price_domestic)}</span></span></li>`;
    parts.push(`<p><b>Compradores estrangeiros ${info('foreign')}:</b> em ${f.n} concelhos com dados, quem tem domicílio fiscal no estrangeiro paga em mediana ${fmt.spct(f.median_premium, 0)} por m² face a quem reside em Portugal; pagam mais em ${Math.round(f.share_above * 100)}% desses concelhos. O mapa tem este indicador ("Prémio pago por estrangeiros").</p>
      <p class="muted"><b>Maior prémio pago por estrangeiros</b> (estrangeiros vs residentes, €/m²)</p><ul class="ol-list">${f.top.map(item).join('')}</ul>`);
  }
  if (D.companies) {
    const c = D.companies;
    const item = (x) => `<li><span>${lnk(x.dico, x.name)}</span><span class="v">${fmt.spct(x.premium, 0)} <span class="muted">${fmt.eur(x.price_companies)} vs ${fmt.eur(x.price_households)}</span></span></li>`;
    parts.push(`<p><b>Empresas vs famílias ${info('companies')}:</b> em ${c.n} concelhos com dados, empresas e outras entidades pagam em mediana ${fmt.spct(c.median_premium, 0)} por m² face às famílias; pagam mais em ${Math.round(c.share_above * 100)}% desses concelhos.</p>
      <p class="muted"><b>Maior prémio pago por empresas</b> (empresas vs famílias, €/m²)</p><ul class="ol-list">${c.top.map(item).join('')}</ul>`);
  }
  return parts.length ? `<h3>Procura: volume, estrangeiros e empresas</h3>${parts.join('')}` : '';
}
function olRent(R) {
  const m = R.backtest;
  const ok = MUNIS.filter((x) => x.rent_fc_growth != null);
  const first = Math.min(...MUNIS.map((x) => (x.rent_first != null ? x.rent_first : Infinity)));
  return `<h3>Rendas: próximo ano ${info('rent_fc')}</h3>
    <p>Renda de novos contratos prevista para ${esc(R.target_year)}${R.target_in_progress ? ' (ano em curso)' : ''}, em ${ok.length} concelhos: variação mediana de <b>${fmt.spct(R.median_growth)}</b> face a ${esc(R.origin_year)}; metade dos concelhos entre ${fmt.spct(R.p25_growth)} e ${fmt.spct(R.p75_growth)}. Os valores e intervalos de cada concelho estão no detalhe e na comparação.</p>
    ${m ? `<p>${esc(R.verdict_pt)}</p>` : ''}
    <p class="muted">Confiança baixa: só há renda anual por concelho desde ${Number.isFinite(first) ? first : '—'} — o backtest tem ${m ? m.n_origins : 0} anos.</p>`;
}
function olTypologies(T) {
  const split = qpt(T.split);
  const cards = T.clusters.map((c) => `<div class="tcard"><b>${c.id}. ${esc(c.name)}</b>${c.n} concelhos · preço mediano ${fmt.eur(c.price_median)}/m² (${fmt.spct(c.level_vs_median, 0)} face à mediana)<br>
    Subida anual: ${fmt.spct(c.growth_before)} até ${split} → ${fmt.spct(c.growth_after)} desde então.
    ${c.valuation_2011_2013 != null ? `<br>Na crise (2011–2013), a avaliação bancária variou ${fmt.spct(c.valuation_2011_2013)} (${c.valuation_2011_2013_n} concelhos com dados).` : ''}
    <br><span class="muted">Mais típicos: ${c.examples.map((e) => lnk(e.dico, e.name)).join(', ')}</span></div>`).join('');
  const q = T.silhouette >= 0.5 ? 'clara' : T.silhouette >= 0.25 ? 'moderada' : 'fraca';
  return `<h3>Tipologias de mercado ${info('typology')}</h3>
    <p>${T.n} concelhos agrupados em ${T.k} tipos pelo nível do preço e pelo ritmo de subida antes e depois de ${split} (início da subida dos juros do BCE). Separação entre grupos ${q} (silhueta ${fmt.n(T.silhouette, 2)}; 0 = sem estrutura, 1 = grupos perfeitos).</p>
    <div id="ol-typo" class="chart"></div><div class="cards">${cards}</div>`;
}
function olRipple(R) {
  const bands = R.bands.filter((b) => b.growth_after != null);
  const lagB = R.bands.filter((b) => b.best_lag_months != null);
  let lagTxt = '';
  if (lagB.length >= 2) {
    const maxLag = Math.max(...lagB.map((b) => b.best_lag_months));
    const corr = lagB.map((b) => `${esc(b.band)}: ${fmt.n(b.peak_corr, 2)}${b.n_lag < 10 ? ` (só ${b.n_lag} concelhos)` : ''}`).join('; ');
    lagTxt = maxLag <= 2
      ? `Sem atraso detetável: a variação anual da avaliação bancária de cada concelho acompanha a da metrópole mais próxima no mesmo mês (desfasamento ótimo de 0 a ${maxLag} meses em todas as faixas). O que muda com a distância é a força da ligação (correlação): ${corr}.`
      : `Desfasamento que melhor liga cada faixa à metrópole mais próxima: ${lagB.map((b) => `${esc(b.band)}: ${b.best_lag_months} meses`).join('; ')}. Correlação: ${corr}.`;
  }
  const g = bands.length >= 2 ? `Subida anual mediana desde ${qpt(R.split)}, por distância a Lisboa/Porto: ${bands.map((b) =>
    `${esc(b.band)} ${fmt.spct(b.growth_after)}${b.n_growth < 10 ? ` (só ${b.n_growth} concelhos)` : ''}`).join('; ')}.` : '';
  return `<h3>Distância a Lisboa e Porto: há efeito de propagação? ${info('ripple')}</h3>
    <p>${g} ${lagTxt}</p>${bands.length ? '<div id="ol-ripple" class="chart"></div>' : ''}<p class="muted">Ilhas excluídas. Cada concelho é comparado com a metrópole mais próxima (Lisboa ou Porto).</p>`;
}
function olFair(F) {
  const eff = F.effects.map((e) => e.kind === 'elasticity'
    ? `+10% de ${esc(e.label)} → ${fmt.spct(e.effect_10pct)} no preço`
    : e.feature === 'coastal' ? `estar no litoral → ${fmt.spct(e.effect_unit, 0)} no preço` : `${esc(e.label)} → ${fmt.spct(e.effect_unit, 2)} no preço`);
  const item = (x) => `<li><span>${lnk(x.dico, x.name)}${x.volatile ? ' ⚠' : ''}${x.coastal ? ' <span class="muted">(litoral)</span>' : ''}</span><span class="v">${fmt.spct(x.gap, 0)} <span class="muted">${fmt.eur(x.price)} vs ${fmt.eur(x.fv_price)}</span></span></li>`;
  return `<h3>Valor justo: o que os fundamentos explicam ${info('fv')}</h3>
    <p>${F.effects.some((e) => e.feature === 'log_irs') ? 'Salário, rendimento de quem vive' : 'Rendimento'}, densidade, envelhecimento, migração, litoral, distância a Lisboa/Porto${F.effects.some((e) => e.feature === 'secondary_share') ? ', 2.ª habitação' : ''} e região explicam <b>${fmt.pct(F.r2_cv, 0)}</b> das diferenças de preço entre ${F.n} concelhos (validação cruzada: medido em concelhos que o modelo não viu). ${Math.round(F.share_within_20pct * 100)}% dos concelhos estão a menos de 20% do seu valor justo. Mantendo o resto igual: ${eff.join('; ')}.</p>
    <div class="ol-cols">
      <div><p class="muted"><b>Mais acima do valor justo</b> (preço vs valor justo, €/m²)</p><ul class="ol-list">${F.top_above.map(item).join('')}</ul></div>
      <div><p class="muted"><b>Mais abaixo do valor justo</b></p><ul class="ol-list">${F.top_below.map(item).join('')}</ul></div>
    </div>
    ${F.candidate_tests && F.candidate_tests.length ? `<p class="muted"><b>Variáveis novas testadas</b> (${esc(F.rule)}): ${F.candidate_tests.map((t) => `${esc(t.label)} ${t.passes ? '<b>entrou</b>' : 'ficou de fora'} (R² ${fmt.n(t.r2_base, 3)} → ${fmt.n(t.r2_with, 3)})`).join('; ')}.${F.candidate_tests.some((t) => t.passes && t.feature === 'log_irs') ? ' Concelhos sem IRS publicado ficam sem valor justo.' : ''} Atenção: o rendimento e a 2.ª habitação também são consequência dos preços (quem pode pagar mais vive onde é caro), por isso estes efeitos descrevem, não provam causa.</p>` : ''}
    <p class="muted">Um desvio grande não é prova de bolha: pode ser praia, turismo, universidade ou qualidade das casas, que o modelo não vê. A deteção do litoral a partir das fronteiras simplificadas falha alguns casos (ex.: a costa de Alcácer do Sal). O mapa tem este indicador ("Preço face ao valor justo").</p>`;
}
function olRates(R) {
  const rows = R.shocks.map((s) => `<tr><td>Euribor ${s.shock > 0 ? '+' : '−'}${fmt.n(Math.abs(s.shock), 0)} p.p.</td><td>${fmt.spct(s.payment_change)}</td><td>${fmt.spct(s.capacity_change)}</td>` +
    `<td>${s.price_effect_12m != null ? `${fmt.spct(s.price_effect_12m)} <span class="muted">(${fmt.spct(s.price_effect_12m_ci90[0])} a ${fmt.spct(s.price_effect_12m_ci90[1])})</span>` : '<span class="muted">não identificável</span>'}</td></tr>`).join('');
  let hist = '';
  if (R.beta != null) {
    const e = Math.exp(R.beta) - 1, lo = Math.exp(R.beta_ci90[0]) - 1, hi = Math.exp(R.beta_ci90[1]) - 1;
    hist = R.credible
      ? `Historicamente (HPI ${qpt(R.hpi_start)}–${qpt(R.hpi_end)}), cada +1 p.p. da Euribor num ano associou-se a ${fmt.spct(e)} no preço nesse ano (intervalo de 90%: ${fmt.spct(lo)} a ${fmt.spct(hi)}).`
      : `A relação histórica entre Euribor e preços (HPI ${qpt(R.hpi_start)}–${qpt(R.hpi_end)}) aponta para ${fmt.spct(e)} por cada +1 p.p., mas o intervalo de 90% (${fmt.spct(lo)} a ${fmt.spct(hi)}) inclui zero: em Portugal, a subida de 2022 coincidiu com inflação alta e procura externa forte, e os dados não isolam o efeito. Por isso não mostramos um efeito nos preços — só a aritmética, que é certa.`;
  }
  return `<h3>Juros: e se a Euribor mudar 1 p.p.? ${info('rates')}</h3>
    <p>Hoje: Euribor 12M de ${fmt.n(R.euribor_now, 2)}% (${esc(R.euribor_month)}); taxa típica de ${fmt.n(R.rate_now, 2)}% (${R.passthrough != null ? rateTxt(R) : `Euribor + ${fmt.n(R.spread, 2)} p.p.${R.spread_source && R.spread_source !== 'assumed'
      ? `: diferença real entre a taxa média dos novos créditos à habitação em Portugal e a Euribor, ${esc(R.spread_source)}` : ', valor assumido'}`}), crédito a ${R.years} anos.</p>
    <div class="table-wrap"><table class="ol-table"><thead><tr><th>Cenário</th><th>Prestação (mesmo empréstimo)</th><th>Quanto se pode pedir (mesma prestação)</th><th>Efeito histórico no preço (12m)</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p>${hist}</p>`;
}
const CYCLE_SHORT = { up_up: 'preço a subir, mais compras', up_down: 'preço a subir, menos compras', down_down: 'preço a descer, menos compras', down_up: 'preço a descer, mais compras' };
function olSignals(G) {
  const name = (r) => esc(r.label || r.signal);
  const row = (r) => `<tr><td>${name(r)}</td><td>${r.gain_fc == null ? '—' : fmt.spct(r.gain_fc, 1)}</td><td>${r.gain_h1 == null ? '—' : fmt.spct(r.gain_h1, 1)}</td><td>${r.passes ? '<b>passa</b>' : esc(r.status)}</td></tr>`;
  const lab = Object.fromEntries(G.rows.map((r) => [r.signal, r.label]));
  const ex = G.exploratory || {};
  const exTxt = Object.entries(ex).map(([k, e]) => `${k === 'apt' ? 'apartamentos' : 'moradias'} (${e.n_origins} origens desde ${qpt(e.first_origin)}): ${e.rows.map((r) => `${esc(lab[r.signal] ? lab[r.signal].split(' (')[0] : r.signal)} ${fmt.spct(r.gain_fc, 1)}`).join(', ')}`).join('; ');
  const pass = G.rows.filter((r) => r.passes);
  return `<h3>Que sinais ajudam a prever o preço? ${info('signals')}</h3>
    <p>${pass.length ? `${pass.length} ${pass.length === 1 ? 'sinal passa' : 'sinais passam'} a regra: ${pass.map(name).join(', ')}.` : '<b>Nenhum dos sinais novos melhora a previsão</b> das vendas do INE pela regra fixada: ficam como contexto, não entram no modelo.'} Ganho = redução do erro médio face à previsão base (positivo = melhor), a ${G.h_fc} trimestres e a 1 trimestre, em ${qpt(G.first_origin)}–${qpt(G.last_origin)}.</p>
    <div class="table-wrap"><table class="ol-table"><thead><tr><th>Sinal</th><th>Ganho a ${G.h_fc} trim.</th><th>Ganho a 1 trim.</th><th>Regra</th></tr></thead><tbody>${G.rows.map(row).join('')}</tbody></table></div>
    ${exTxt ? `<p class="muted">Exploratório, com a avaliação bancária (não decide): ${exTxt}. Resultados de sinal trocado entre apartamentos e moradias indicam ruído, não um efeito real. As vendas do INE só existem desde 2019: a amostra é curta e o teste tem pouca potência.</p>` : ''}`;
}
// taxa dos novos créditos à habitação por prazo de fixação (BCE) e parte a taxa variável
function rateMixTxt(M) {
  if (!M) return '';
  const order = ['f', 'i', 'o', 'p'].filter((k) => M.rates && M.rates[k]);
  const r = order.map((k) => { const x = M.rates[k]; return `${esc(x.label)}: <b>${fmt.n(x.value, 2)}%</b>${x.year_ago != null ? ` <span class="muted">(${fmt.n(x.year_ago, 2)}% um ano antes)</span>` : ''}`; });
  const per = order.length ? M.rates[order[0]].period : M.share_variable && M.share_variable.period;
  const sv = M.share_variable ? ` Parte dos créditos novos a taxa variável ou fixa até 1 ano: <b>${fmt.pct(M.share_variable.value, 0)}</b>${M.share_variable.year_ago != null ? ` (${fmt.pct(M.share_variable.year_ago, 0)} um ano antes)` : ''}.` : '';
  return `<p>Taxa média dos novos créditos à habitação em ${esc(per || '')}, por prazo de fixação da taxa (BCE): ${r.join('; ')}.${sv} A calculadora usa a média de todos; um crédito a taxa fixa ou mista paga a taxa do seu tipo durante o prazo fixo.</p>`;
}
function olCredit(C) {
  return `<h3>Crédito à habitação novo ${info('credit')}</h3>
    <p>Nos 12 meses até ${esc(C.until)} os bancos concederam <b>${fmt.n(C.last12 / 1000, 1)} mil M€</b> em novos créditos à habitação${C.change != null ? ` (${fmt.spct(C.change, 0)} face aos 12 meses anteriores)` : ''}; ${C.peak.period === C.until ? 'é o valor mais alto da série (nominal, desde 2003)' : `o máximo da série foi ${fmt.n(C.peak.value / 1000, 1)} mil M€ (12 meses até ${esc(C.peak.period)})`}.${C.reneg_share != null ? ` Cerca de ${fmt.pct(C.reneg_share, 0)} foram renegociações de créditos antigos; o crédito novo "puro" somou ${fmt.n(C.pure12 / 1000, 1)} mil M€.` : ''}</p>
    ${rateMixTxt(OL.rate_mix)}
    <div class="chart-cap"><span>Novos créditos à habitação, soma de 12 meses (M€, nominal)</span></div><div id="ol-credit" class="chart"></div>`;
}
function olCycle(C) {
  const c = C.counts, late = C.late.slice(0, 10).map((x) => `<li><span>${lnk(x.dico, x.name)}</span><span class="v">compras ${fmt.spct(x.v, 0)} <span class="muted">preço ${fmt.spct(x.g)} · ${fmt.n(x.n, 0)} aval.</span></span></li>`).join('');
  const nat = C.national && C.national.length ? C.national[C.national.length - 1] : null;
  return `<h3>Ciclo preço–volume ${info('cycle')}</h3>
    <p>Nos ${C.n} concelhos com mercado suficiente (≥ ${C.min_volume} avaliações em 3 meses): <b>${c.up_up}</b> com preço a subir e mais compras com crédito, <b>${c.up_down}</b> com preço a subir mas <b>menos</b> compras, ${c.down_down} com preço a descer e menos compras, ${c.down_up} com preço a descer e mais compras.
      No concelho típico, o preço subiu ${fmt.spct(C.median_price_growth)} e as compras com crédito ${fmt.spct(C.median_volume_growth, 0)} num ano.${nat ? ` No país, no trimestre ${qpt(nat[0])}: avaliação ${fmt.spct(nat[1])} e número de avaliações ${fmt.spct(nat[2], 0)} face a um ano antes.` : ''}</p>
    <div class="chart-cap"><span>Cada ponto é um concelho: preço a 12 meses (vertical) contra compras com crédito num ano (horizontal). Clica num ponto para o detalhe.</span></div>
    <div id="ol-cycle" class="chart tall"></div>
    ${C.national ? '<div class="chart-cap"><span>País, por trimestre: variação num ano da avaliação bancária (€/m²) e do número de avaliações</span></div><div id="ol-cycle-nat" class="chart"></div>' : ''}
    <p class="muted"><b>Preço a subir, compras a cair mais</b> (fase típica de fim de ciclo)</p><ul class="ol-list wrap-list">${late}</ul>
    <p class="muted">A queda do volume costuma vir antes do abrandamento dos preços, mas o desfasamento varia muito e nem toda a queda de volume acaba em descida de preços (pode ser falta de casas à venda). O volume só conta compras com crédito.</p>`;
}
function cycleChart(id, C) {
  const txt = css('--muted'), line = css('--line');
  const late = C.points.filter((p) => p.phase === 'up_down'), other = C.points.filter((p) => p.phase !== 'up_down');
  const pts = (arr) => arr.map((p) => ({ value: [p.v * 100, p.g * 100], name: p.name, dico: p.dico, n: p.n }));
  const lim = (k) => { const v = C.points.map((p) => Math.abs(p[k])).sort((a, b) => a - b); return Math.ceil(quantile(v, 0.97) * 100 / 10) * 10 || 10; };
  const lx = lim('v'), ly = lim('g');
  const ch = freshChart(id);
  ch.setOption({
    animation: false,
    grid: { left: 8, right: 16, top: 34, bottom: 28, containLabel: true },
    legend: { top: 0, right: 0, textStyle: { color: txt } },
    tooltip: { trigger: 'item', confine: true, formatter: (p) => `<b>${esc(p.data.name)}</b><br>Preço: ${fmt.spct(p.data.value[1] / 100)}<br>Compras com crédito: ${fmt.spct(p.data.value[0] / 100, 0)}<br>${fmt.n(p.data.n, 0)} avaliações em 3 meses<br><span style="color:#888">clica para o detalhe</span>` },
    xAxis: { type: 'value', min: -lx, max: lx, name: 'Compras com crédito, variação num ano (%)', nameLocation: 'middle', nameGap: 22, nameTextStyle: { color: txt, fontSize: 11 }, axisLabel: { color: txt, formatter: (v) => v + '%' }, splitLine: { lineStyle: { color: line } } },
    yAxis: { type: 'value', min: -Math.min(ly, 20), max: ly, axisLabel: { color: txt, formatter: (v) => v + '%' }, splitLine: { lineStyle: { color: line } } },
    series: [
      { name: 'Preço a subir, menos compras', type: 'scatter', symbolSize: 9, itemStyle: { color: css('--s2'), borderColor: css('--card'), borderWidth: 1 }, data: pts(late),
        markLine: { silent: true, symbol: 'none', lineStyle: { color: txt, type: 'solid', width: 1 }, label: { show: false }, data: [{ xAxis: 0 }, { yAxis: 0 }] } },
      { name: 'Restantes', type: 'scatter', symbolSize: 9, itemStyle: { color: css('--s1'), borderColor: css('--card'), borderWidth: 1 }, data: pts(other) },
    ],
  }, true);
  ch.on('click', (e) => e.data && e.data.dico && select(e.data.dico));
}
function olValGap(V) {
  const it = (x) => `<li><span>${lnk(x.dico, x.name)}</span><span class="v">${x.value >= 0 ? '+' : '−'}${fmt.n(Math.abs(x.value) * 100, 0)} p.p. <span class="muted">agora ${fmt.spct(x.gap, 0)}</span></span></li>`;
  const last = V.series.length ? V.series[V.series.length - 1] : null, first = V.series.length ? V.series[0] : null;
  return `<h3>Avaliação bancária vs preço pago ${info('val_gap')}</h3>
    <p>No concelho típico, a avaliação bancária média dos 12 meses até ${qpt(V.period)} está <b>${fmt.spct(V.median_gap, 0)}</b> face ao preço mediano de venda${V.median_change != null ? `, ${V.median_change >= 0 ? 'mais' : 'menos'} ${fmt.n(Math.abs(V.median_change) * 100, 1)} p.p. do que um ano antes (a diferença ${V.median_change < 0 ? 'alargou-se: as avaliações ficaram para trás dos preços' : 'estreitou-se'} em ${Math.round((V.median_change < 0 ? 1 - V.share_widening : V.share_widening) * 100)}% dos ${V.n_change} concelhos)` : ''}.${last && first ? ` No país: ${fmt.spct(first[1], 1)} em ${qpt(first[0])}, ${fmt.spct(last[1], 1)} em ${qpt(last[0])}.` : ''}</p>
    ${V.series.length > 3 ? '<div id="ol-valgap" class="chart"></div>' : ''}
    <div class="ol-cols">
      <div><p class="muted"><b>Avaliação a ficar para trás do preço</b> (variação num ano)</p><ul class="ol-list wrap-list">${V.lagging.map(it).join('')}</ul></div>
      <div><p class="muted"><b>Avaliação a avançar mais do que o preço</b></p><ul class="ol-list wrap-list">${V.leading.map(it).join('')}</ul></div>
    </div>
    <p class="muted">O nível da diferença reflete sobretudo casas diferentes (a avaliação só cobre compras com crédito). ${V.min_volume ? `As listas só incluem concelhos com pelo menos ${V.min_volume} avaliações em 3 meses.` : ''} Concelhos com avaliação publicada em pelo menos 9 dos 12 meses.</p>`;
}
function olCosts(K) {
  const row = (label, x) => (x ? `<tr><td>${label}</td><td>${fmt.spct(x.yoy)}</td><td>${fmt.spct(x.since_2021, 0)}</td></tr>` : '');
  const pn = K.prices.new, pe = K.prices.existing;
  return `<h3>Custo de construção vs preço ${info('costs')}</h3>
    <p>O custo de construir habitação nova subiu ${fmt.spct(K.yoy)} no último ano e ${fmt.spct(K.since_2021, 0)} desde 2021 (até ${esc(K.until)})${pn ? `; o preço das casas novas subiu ${fmt.spct(pn.since_2021, 0)} no mesmo período${pe ? ` e o das usadas ${fmt.spct(pe.since_2021, 0)}` : ''}` : ''}.${pn && pn.since_2021 > K.since_2021 * 1.3 ? ' Os preços subiram bem mais do que o custo da obra: a diferença vem de outros fatores (terreno, procura, margens), não do custo de construir.' : ''}</p>
    <div class="table-wrap"><table class="ol-table"><thead><tr><th></th><th>Último ano</th><th>Desde 2021</th></tr></thead><tbody>
      ${row('Custo de construção (total)', K)}${row('— materiais', K.parts.materials)}${row('— mão de obra', K.parts.labour)}
      ${row(`Preço das casas novas (${pn ? qpt(pn.until) : ''})`, pn)}${row('Preço das casas usadas', pe)}</tbody></table></div>`;
}
function olSupply(S) {
  const L = S.series.licensed || [], C = S.series.completed || [];
  const ll = L[L.length - 1], lc = C[C.length - 1];
  const peak = (arr) => arr.reduce((a, b) => (b[1] > a[1] ? b : a), arr[0]);
  const low = (arr) => arr.reduce((a, b) => (b[1] < a[1] ? b : a), arr[0]);
  const rl = S.recent.licensed, rc = S.recent.completed;
  return `<h3>Construção nova ${info('supply_new')}</h3>
    <p>${ll ? `Em ${ll[0]} licenciaram-se <b>${fmt.n(ll[1], 0)}</b> fogos novos${ll[2] != null ? ` (${fmt.n(ll[2], 1)} por 1000 alojamentos)` : ''}, contra ${fmt.n(low(L)[1], 0)} no mínimo de ${low(L)[0]} e ${fmt.n(peak(L)[1], 0)} em ${peak(L)[0]}.` : ''}
      ${lc ? ` Concluíram-se ${fmt.n(lc[1], 0)} em ${lc[0]}${lc[2] != null ? ` (${fmt.n(lc[2], 1)} por 1000)` : ''}, longe dos ${fmt.n(peak(C)[1], 0)} de ${peak(C)[0]}.` : ''}
      ${rl && rl.change != null ? ` Nos 12 meses até ${esc(rl.until)}: ${fmt.n(rl.last12, 0)} licenciados (${fmt.spct(rl.change, 0)} face aos 12 meses anteriores)` : ''}${rc && rc.change != null ? `; nos 4 trimestres até ${qpt(rc.until)}: ${fmt.n(rc.last12, 0)} concluídos (${fmt.spct(rc.change, 0)})` : ''}.</p>
    <div class="chart-cap"><span>País: fogos novos por ano (anos completos)</span></div><div id="ol-supply" class="chart"></div>
    ${S.mix ? `<p class="muted" style="margin-top:10px"><b>Que casas se licenciam</b> — peso de cada tipologia nos fogos licenciados, face à subida do preço de venda dessa tipologia no país</p>
    <div class="table-wrap"><table class="ol-table"><thead><tr><th>Tipologia</th><th>% das licenças ${S.mix.year_before}</th><th>% das licenças ${S.mix.year}</th><th>Preço, 12 meses (país)</th></tr></thead><tbody>
    ${S.mix.rows.map((r) => `<tr><td>${esc(r.label)}</td><td>${fmt.pct(r.share_before, 0)}</td><td>${fmt.pct(r.share_now, 0)}</td><td>${fmt.spct(r.price_growth_1y)}</td></tr>`).join('')}</tbody></table></div>` : ''}
    <p class="muted">O INE só publica licenças e conclusões até às regiões, não por concelho. Licenças são oferta futura (2 a 3 anos até à conclusão) e nem todas são construídas. Só contexto: não entra no score.</p>`;
}
function olEffortMuni(E) {
  const last = E.median[E.median.length - 1], first = E.median.find((r) => r[1] != null);
  const it = (r) => `<li><span>${lnk(r.dico, r.name)}</span><span class="v">${fmt.pct(r.from, 0)} → ${fmt.pct(r.to, 0)}</span></li>`;
  return `<p><b>Por concelho</b> ${info('effort_hist_muni')}: a meio dos concelhos, a prestação de 90 m² ao preço local passou de ${fmt.pct(first[1], 0)} para <b>${fmt.pct(last[1], 0)}</b> do rendimento mediano do IRS entre ${qpt(first[0])} e ${qpt(last[0])}${E.n_doubled != null ? `; em <b>${E.n_doubled} de ${E.n_compared}</b> concelhos o esforço pelo menos duplicou` : ''}. O gráfico de cada concelho está no detalhe.</p>
    ${E.risers ? `<p class="muted"><b>Onde o esforço mais subiu</b> (IRS, concelhos com 20+ avaliações em 3 meses)</p><ul class="ol-list wrap-list">${E.risers.map(it).join('')}</ul>` : ''}`;
}
function olAffHist(A) {
  const s = A.series, last = A.last, first = A.first;
  const pre = s.find((r) => r.period === '2019Q4') || s.find((r) => r.period.startsWith('2019'));
  const eff = (r) => (r.effort_irs != null ? r.effort_irs : r.effort_wage);
  const lbl = last.effort_irs != null ? 'do rendimento mediano (IRS, após imposto)' : 'do salário médio bruto';
  const key = last.effort_irs != null ? 'effort_irs' : 'effort_wage';
  return `<h3>Esforço de compra ao longo do tempo ${info('afford_hist')}</h3>
    <p>Para uma casa de ${A.area} m² à avaliação bancária mediana do país, com ${Math.round(A.ltv * 100)}% de crédito a ${A.years} anos à taxa média dos novos créditos, a prestação era de ${fmt.eur(first.payment)}/mês em ${qpt(first.period)}${pre ? `, ${fmt.eur(pre.payment)} no fim de 2019` : ''} e é de <b>${fmt.eur(last.payment)}/mês</b> em ${qpt(last.period)} (taxa ${fmt.n(last.rate, 2)}%, avaliação ${fmt.eur(last.price)}/m²).
      ${eff(last) != null ? `Isto é <b>${fmt.pct(eff(last), 0)}</b> ${lbl} do país${pre && eff(pre) != null ? `, contra ${fmt.pct(eff(pre), 0)} no fim de 2019` : ''}.` : ''}
      ${A[key + '_max'] ? ` Desde ${qpt(s.find((r) => r[key] != null).period)}: máximo de ${fmt.pct(A[key + '_max'].value, 0)} em ${qpt(A[key + '_max'].period)} e mínimo de ${fmt.pct(A[key + '_min'].value, 0)} em ${qpt(A[key + '_min'].period)}.` : ''}
      A prestação mais baixa da série foi ${fmt.eur(A.payment_min.value)} em ${qpt(A.payment_min.period)}, quando os juros estavam no mínimo.</p>
    <div class="chart-cap"><span>Prestação mensal da mesma casa (€)</span></div><div id="ol-ah-pay" class="chart"></div>
    ${s.some((r) => eff(r) != null) ? '<div class="chart-cap"><span>Prestação em % do rendimento do país</span></div><div id="ol-ah-eff" class="chart"></div>' : ''}
    <p class="muted">A avaliação bancária só cobre casas compradas com crédito. Rendimentos nacionais: ${s.some((r) => r.irs_year) ? 'mediana do IRS após imposto (÷ 12)' : ''}${s.some((r) => r.irs_year) && s.some((r) => r.wage_year) ? ' e ' : ''}${s.some((r) => r.wage_year) ? 'salário médio bruto' : ''}; depois do último ano publicado repete-se esse ano (no máximo 2 anos), o que exagera um pouco o esforço recente.${s.some((r) => r.irs_year) ? ' A linha do IRS fica acima da do salário porque a mediana de quem declara IRS (incluindo pensionistas e tempo parcial, depois do imposto) é mais baixa do que o salário médio bruto.' : ''}</p>`;
}
function olEurope(E) {
  const pt = E.pt;
  return `<h3>Portugal face à Europa ${info('europe')}</h3>
    <p>Até ${qpt(E.period)}, os preços da habitação em Portugal subiram <b>${fmt.spct(pt.real_2015, 0)}</b> acima da inflação desde 2015 (${fmt.spct(pt.nominal_2015, 0)} sem descontar a inflação) — <b>${E.rank}.º</b> de ${E.n} países da UE com dados; a mediana dos países foi ${fmt.spct(E.median_real_2015, 0)}.
      No último ano: ${fmt.spct(pt.real_1y)} acima da inflação${E.rank_1y ? ` (${E.rank_1y}.º de ${E.n_1y}; mediana ${fmt.spct(E.median_real_1y)})` : ''}.${pt.from_peak < -0.005 ? ` Está ${fmt.spct(pt.from_peak, 0)} abaixo do máximo real.` : ' Está no máximo da série, em termos reais.'}</p>
    <div class="chart-cap"><span>Subida real desde 2015 por país (HPI ÷ IHPC)</span></div><div id="ol-eu-bars" class="chart" style="height:${Math.max(320, E.countries.length * 18 + 40)}px"></div>
    <div class="chart-cap"><span>Preço real, 2015 = 100: Portugal e a mediana dos países da UE</span></div><div id="ol-eu-line" class="chart"></div>
    <p class="muted">Compara ritmos de subida, não níveis de preço. A subida forte em Portugal partiu de preços muito baixos depois da crise de 2011–2013. Fonte: Eurostat (prc_hpi_q, prc_hicp_midx).</p>`;
}
function euBars(id, E) {
  const txt = css('--muted'), line = css('--line');
  const rows = E.countries.slice().reverse();
  freshChart(id).setOption({
    animation: false,
    grid: { left: 8, right: 40, top: 8, bottom: 8, containLabel: true },
    tooltip: { trigger: 'item', confine: true, formatter: (p) => { const r = rows[p.dataIndex]; return `<b>${esc(r.name)}</b><br>Real desde 2015: ${fmt.spct(r.real_2015, 0)}<br>Nominal: ${fmt.spct(r.nominal_2015, 0)}<br>Real no último ano: ${fmt.spct(r.real_1y)}`; } },
    xAxis: { type: 'value', axisLabel: { color: txt, formatter: (v) => v + '%' }, splitLine: { lineStyle: { color: line } } },
    yAxis: { type: 'category', data: rows.map((r) => r.name), axisLabel: { color: txt, fontSize: 11 }, axisLine: { lineStyle: { color: line } } },
    series: [{ type: 'bar', barMaxWidth: 12, label: { show: true, position: 'right', color: txt, fontSize: 10, formatter: (p) => fmt.spct(p.value / 100, 0) },
      data: rows.map((r) => ({ value: +(r.real_2015 * 100).toFixed(1), itemStyle: { color: r.geo === 'PT' ? css('--s2') : css('--s1'), borderRadius: r.real_2015 < 0 ? [4, 0, 0, 4] : [0, 4, 4, 0] } })) }],
  }, true);
}
function renderOutlook() {
  const body = $('#outlook-body');
  if (!OL || !(OL.sales || OL.rent || OL.regimes)) {
    body.innerHTML = '<p class="muted">Perspetivas ainda não geradas nesta build (corre <code>python -m imopt build</code>).</p>';
    return;
  }
  $('#ol-generated').textContent = `Calculado ${OL.build_date || ''}${OL.demo ? ' · dados sintéticos de demonstração' : ''}`;
  const parts = [];
  const add = (name, fn) => { try { parts.push(fn()); } catch (e) { console.error(`Falha em perspetivas/${name}:`, e); } };
  add('termómetro', () => olThermo());
  if (OL.sales) add('vendas', () => olSales(OL.sales));
  if (OL.tracking) add('arquivo', () => olTracking(OL.tracking));
  if (OL.demand) add('procura', () => olDemand(OL.demand));
  if (OL.fc_apt || OL.fc_house) add('tipos', () => olTypes(OL.fc_apt, OL.fc_house));
  if (OL.rent) add('rendas', () => olRent(OL.rent));
  if (OL.regimes) add('regimes', () => `<h3>Regimes do mercado (HPI nacional) ${info('regimes')}</h3><div id="ol-regimes" class="chart tall"></div><ul class="read">${OL.regimes.segments.map((s, i) =>
    `<li>${qpt(s.start)} a ${qpt(s.end)}: ${fmt.spct(s.growth_ann)}/ano${s.growth_ann_real != null ? ` (${fmt.spct(s.growth_ann_real)} descontada a inflação)` : ''}${i === OL.regimes.segments.length - 1 ? ' — <b>fase atual</b>' : ''}</li>`).join('')}</ul>`);
  if (OL.typologies) add('tipologias', () => olTypologies(OL.typologies));
  if (OL.ripple) add('propagação', () => olRipple(OL.ripple));
  if (OL.fair_value) add('valor justo', () => olFair(OL.fair_value));
  if (OL.rates) add('juros', () => olRates(OL.rates));
  if (OL.europe) add('europa', () => olEurope(OL.europe));
  if (OL.afford_hist) add('esforço no tempo', () => olAffHist(OL.afford_hist) + (OL.effort_muni ? olEffortMuni(OL.effort_muni) : ''));
  if (OL.supply) add('oferta', () => olSupply(OL.supply));
  if (OL.costs) add('custos', () => olCosts(OL.costs));
  if (OL.credit) add('crédito', () => olCredit(OL.credit));
  if (OL.signals) add('sinais', () => olSignals(OL.signals));
  if (OL.cycle) add('ciclo', () => olCycle(OL.cycle));
  if (OL.val_gap) add('avaliação', () => olValGap(OL.val_gap));
  parts.push(`<h3>Limites</h3><ul class="read">${(OL.limits || []).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`);
  body.innerHTML = parts.join('');
  const todo = [];
  const chart = (name, fn) => todo.push([name, fn]);
  const runCharts = () => todo.splice(0).forEach(([name, fn]) => { try { fn(); } catch (e) { console.error(`Falha no gráfico ${name}:`, e); } });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); runCharts(); } }, { rootMargin: '600px 0px' });
    io.observe($('#outlook'));
    window.addEventListener('beforeprint', runCharts);
  } else setTimeout(runCharts, 0);
  if ($('#ol-regimes')) chart('regimes', () => regimesChart('ol-regimes', OL.regimes));
  if ($('#ol-cycle')) chart('ciclo', () => cycleChart('ol-cycle', OL.cycle));
  if ($('#ol-credit')) chart('crédito', () => lineChart('ol-credit', 'Crédito', [
    { name: 'Novas operações', data: OL.credit.series, fmt: (v) => fmt.n(v, 0) + ' M€' },
    ...(OL.credit.series_pure ? [{ name: 'Crédito novo puro', data: OL.credit.series_pure, fmt: (v) => fmt.n(v, 0) + ' M€' }] : []),
  ], { names: ['M€ em 12 meses'], notitle: true }));
  if ($('#ol-eu-bars')) chart('europa barras', () => euBars('ol-eu-bars', OL.europe));
  if ($('#ol-eu-line')) chart('europa linha', () => lineChart('ol-eu-line', 'Preço real', [
    { name: 'Portugal', data: OL.europe.series.PT.map((r) => [qpt(r[0]), r[1]]), fmt: (v) => fmt.n(v, 0) },
    { name: 'Mediana UE', data: OL.europe.series.median.map((r) => [qpt(r[0]), r[1]]), fmt: (v) => fmt.n(v, 0) },
  ], { names: ['2015 = 100'], refs: [{ y: 100, label: '2015' }], notitle: true }));
  if ($('#ol-supply')) chart('oferta', () => lineChart('ol-supply', 'Fogos novos', [
    ...(OL.supply.series.licensed ? [{ name: 'Licenciados', data: OL.supply.series.licensed.map((r) => [r[0], r[1]]), fmt: (v) => fmt.n(v, 0) }] : []),
    ...(OL.supply.series.completed ? [{ name: 'Concluídos', data: OL.supply.series.completed.map((r) => [r[0], r[1]]), fmt: (v) => fmt.n(v, 0) }] : []),
  ], { names: ['Fogos por ano'], notitle: true }));
  if ($('#ol-ah-pay')) chart('esforço €', () => lineChart('ol-ah-pay', 'Prestação', [
    { name: 'Prestação', data: OL.afford_hist.series.map((r) => [qpt(r.period), Math.round(r.payment)]), fmt: (v) => fmt.eur(v) + '/mês' },
  ], { notitle: true }));
  if ($('#ol-ah-eff')) chart('esforço %', () => lineChart('ol-ah-eff', 'Esforço', [
    ...(OL.afford_hist.series.some((r) => r.effort_irs != null) ? [{ name: 'Rendimento IRS após imposto', data: OL.afford_hist.series.filter((r) => r.effort_irs != null).map((r) => [qpt(r.period), +(r.effort_irs * 100).toFixed(1)]), fmt: (v) => fmt.n(v, 0) + '%' }] : []),
    ...(OL.afford_hist.series.some((r) => r.effort_wage != null) ? [{ name: 'Salário médio bruto', data: OL.afford_hist.series.filter((r) => r.effort_wage != null).map((r) => [qpt(r.period), +(r.effort_wage * 100).toFixed(1)]), fmt: (v) => fmt.n(v, 0) + '%' }] : []),
  ], { names: ['% do rendimento mensal'], notitle: true }));
  if ($('#ol-cycle-nat')) chart('ciclo nacional', () => lineChart('ol-cycle-nat', 'País: variação num ano', [
    { name: 'Avaliação bancária (€/m²)', data: OL.cycle.national.map((r) => [qpt(r[0]), +(r[1] * 100).toFixed(1)]), fmt: (v) => fmt.spct(v / 100) },
    { name: 'Número de avaliações', data: OL.cycle.national.map((r) => [qpt(r[0]), +(r[2] * 100).toFixed(1)]), fmt: (v) => fmt.spct(v / 100, 0) },
  ], { names: ['Variação num ano (%)'], refs: [{ y: 0, label: '0' }], notitle: true }));
  if ($('#ol-valgap')) chart('avaliação', () => lineChart('ol-valgap', 'País', [
    { name: 'Avaliação face ao preço pago', data: OL.val_gap.series.map((r) => [qpt(r[0]), +(r[1] * 100).toFixed(1)]), fmt: (v) => fmt.spct(v / 100) },
  ], { names: ['Avaliação vs preço (%), país'], refs: [{ y: 0, label: '0' }], notitle: true }));
  if ($('#ol-typo')) chart('tipologias', () => {
    const T = OL.typologies, sp = qpt(T.split);
    barChart('ol-typo', T.clusters.map((c) => `Grupo ${c.id}`), [
      { name: `Até ${sp}`, data: T.clusters.map((c) => c.growth_before), color: css('--s1') },
      { name: `Desde ${sp}`, data: T.clusters.map((c) => c.growth_after), color: css('--s2') },
    ], (v) => fmt.spct(v), Object.fromEntries(T.clusters.map((c) => [`Grupo ${c.id}`, `${c.id}. ${c.name}`])));
  });
  if ($('#ol-ripple')) chart('propagação', () => {
    const R = OL.ripple, b = R.bands.filter((x) => x.growth_after != null), sp = qpt(R.split);
    barChart('ol-ripple', b.map((x) => x.band), [
      { name: `Até ${sp}`, data: b.map((x) => x.growth_before), color: css('--s1') },
      { name: `Desde ${sp}`, data: b.map((x) => x.growth_after), color: css('--s2') },
    ], (v) => fmt.spct(v));
  });
}

// ---------- ranking
const COL_HELP = { price: 'price', price_growth_1y: 'g1y', rent: 'rent', gross_yield: 'yield', price_to_income_months: 'p2i',
  rent_to_income: 'r2i', migration_balance: 'migration', aff_effort: 'effort', aff_pay_vs_rent: 'buy_rent', aff_rent_effort: 'rent_effort', fc_growth_12m: 'fc12', score_overall: 'score_overall', band: 'band' };
const COLS = [
  ['name', 'Concelho', (m) => esc(m.name) + (m.volatile ? ' <span title="Preços muito voláteis (poucas transações): score atenuado">⚠</span>' : '')], ['price', '€/m²', (m) => fmt.eur(m.price)],
  ['price_growth_1y', 'Var. 12m', (m) => fmt.pct(m.price_growth_1y)], ['rent', 'Renda €/m²', (m) => (m.rent == null ? '—' : fmt.eur2(m.rent))],
  ['gross_yield', 'Rendib.', (m) => fmt.pct(m.gross_yield, 2)],
  ['price_to_income_months', 'Preço/rend. (m)', (m) => fmt.n(m.price_to_income_months, 1)],
  ['rent_to_income', 'Renda/rend.', (m) => (m.rent_to_income == null ? '—' : fmt.pct(m.rent_to_income, 1))],
  ['aff_effort', 'Esforço', (m) => fmt.pct(m.aff_effort, 0)],
  ['aff_pay_vs_rent', 'Prest./renda', (m) => fmt.spct(m.aff_pay_vs_rent, 0)],
  ['aff_rent_effort', 'Esforço arrend.', (m) => fmt.pct(m.aff_rent_effort, 0)],
  ['migration_balance', 'Saldo migrat.', (m) => (m.migration_balance == null ? '—' : (m.migration_balance >= 0 ? '+' : '') + fmt.n(m.migration_balance, 0))],
  ['fc_growth_12m', 'Prev. 12m', (m) => fmt.spct(m.fc_growth_12m)],
  ['score_overall', 'Score', (m) => fmt.n(m.score_overall)],
  ['band', 'Nível', (m) => pill(m.band)],
];
function renderTable() {
  const q = $('#search').value.trim().toLowerCase();
  const rows = MUNIS.filter((m) => !q || m.name.toLowerCase().includes(q))
    .sort((a, b) => {
      const x = a[sortKey], y = b[sortKey];
      if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1;
      return (typeof x === 'string' ? x.localeCompare(y, 'pt') : x - y) * sortDir;
    });
  $('#table').innerHTML = `<thead><tr>${COLS.map(([k, l]) => `<th data-k="${k}"${COL_HELP[k] ? ` title="${esc(GLOSS[COL_HELP[k]][1])}"` : ''}>${l}${k === sortKey ? (sortDir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}</tr></thead>` +
    `<tbody>${rows.map((m) => `<tr data-d="${esc(m.dico)}">${COLS.map(([, , f]) => `<td>${f(m)}</td>`).join('')}</tr>`).join('')}</tbody>`;
}
// Contexto geral do ranking, uma vez (não depende da pesquisa/ordenação): quantos concelhos em cada
// faixa, e se "Elevado" está ligado a ser caro ou só a subir depressa — a pergunta que motivou isto.
function renderRankingSummary() {
  const el = document.getElementById('ranking-summary');
  if (!el) return;
  const bands = { green: 0, amber: 0, red: 0, none: 0 };
  MUNIS.forEach((m) => bands[m.band || 'none']++);
  let txt = `${bands.red} concelhos em risco elevado, ${bands.amber} em moderado, ${bands.green} em baixo` +
    (bands.none ? `, ${bands.none} sem dados suficientes` : '') + '.';
  const prices = (b) => MUNIS.filter((m) => m.band === b).map((m) => m.price).filter((x) => x != null);
  const medRed = median(prices('red')), medGreen = median(prices('green'));
  if (medRed != null && medGreen != null) {
    const ratio = medRed / medGreen;
    if (ratio <= 0.85) {
      txt += ` Os concelhos "Elevado" tendem a ser mais baratos (mediana ${fmt.eur(medRed)}/m²) do que os "Baixo" ` +
        `(${fmt.eur(medGreen)}/m²): o score mede a velocidade de subida recente, não o preço em si — concelhos ` +
        'pequenos e baratos que sobem depressa em percentagem pontuam mais alto do que mercados caros e ' +
        'estáveis como Lisboa ou o Porto.';
    } else if (ratio >= 1.15) {
      txt += ` Os concelhos "Elevado" são, em geral, mais caros (mediana ${fmt.eur(medRed)}/m²) do que os "Baixo" ` +
        `(${fmt.eur(medGreen)}/m²) — aqui preço alto e crescimento rápido andam juntos, mas há exceções nos dois ` +
        'sentidos (clica num concelho para ver o caso concreto). O score continua a medir velocidade de subida, ' +
        'não o nível de preço em si.';
    } else {
      txt += ` Os concelhos "Elevado" (mediana ${fmt.eur(medRed)}/m²) e "Baixo" (${fmt.eur(medGreen)}/m²) não ` +
        'têm preços claramente diferentes nesta leitura — o score mede sobretudo a velocidade de subida recente, ' +
        'não se o concelho é caro ou barato.';
    }
  }
  el.textContent = txt;
}

// ---------- O meu imóvel (análise não vinculativa, tudo calculado no browser)
const IM_KEY = 'imopt.imovel.v1';
let histP = null, HIST = null;
function ensureHist() {
  if (!histP) histP = j('data/history.json').then((d) => { HIST = d; }).catch(() => { HIST = { parish: {}, val: {}, typ: {}, hicp: [] }; });
  return histP;
}
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const monthTxt = (ym) => { const [y, m] = String(ym).split('-').map(Number); return MESES[m - 1] ? `${MESES[m - 1]} de ${y}` : String(ym); };
function imRead() {
  const f = $('#im-form'), num = (k) => { const v = parseFloat(String(f[k].value).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(v) ? v : null; };
  const name = f.conc.value.trim().toLowerCase();
  const m = MUNIS.find((x) => x.name.toLowerCase() === name);
  return { conc: f.conc.value.trim(), dico: m ? m.dico : null, par: f.par.value || '', date: f.year.value && f.month.value ? `${f.year.value}-${f.month.value}` : '', price: num('price'), area: num('area'), kind: f.kind.value, typ: f.typ.value,
    loan: num('loan'), rate: num('rate'), years: num('years'), income: num('income'), rent: num('rent'),
    cl: num('cl'), vpt: num('vpt'), imi: num('imi'), condo: num('condo'), ins: num('ins'), vac: num('vac'), maint: num('maint'), tax: num('tax') };
}
function imSave(v) { try { localStorage.setItem(IM_KEY, JSON.stringify(v)); } catch { /* sem armazenamento */ } }
function imLoad() {
  let v = null;
  try { v = JSON.parse(localStorage.getItem(IM_KEY) || 'null'); } catch { v = null; }
  if (!v) return;
  const f = $('#im-form');
  ['conc', 'price', 'area', 'kind', 'typ', 'cl', 'vpt', 'loan', 'rate', 'years', 'income', 'rent', 'imi', 'condo', 'ins', 'vac', 'maint', 'tax']
    .forEach((k) => { if (v[k] != null && f[k]) f[k].value = v[k]; });
  // datas antigas guardadas noutro formato (ex.: "4" de um browser sem seletor de mês) são ignoradas
  if (qOfMonth(v.date)) { const [y, m] = v.date.split('-'); f.year.value = y; f.month.value = m; }
  imParishes(v.par);
}
let imParDico = null;
async function imParishes(sel) {
  const f = $('#im-form'), m = MUNIS.find((x) => x.name.toLowerCase() === f.conc.value.trim().toLowerCase());
  if (m && m.dico === imParDico && !sel) return;          // o mesmo concelho: mantém a freguesia escolhida
  imParDico = m ? m.dico : null;
  f.par.innerHTML = '<option value="">— (usar o concelho)</option>';
  if (!m) return;
  await ensurePar();
  const rows = PAR ? PAR.rows.filter((r) => r.dico === m.dico).sort((a, b) => String(a.name).localeCompare(String(b.name), 'pt')) : [];
  f.par.innerHTML += rows.map((r) => `<option value="${esc(r.code)}">${esc(r.name)}${r.price == null ? ' (sem preço publicado)' : ''}</option>`).join('');
  if (sel) f.par.value = sel;
}
// Zonas inundáveis (APA): frase para uma freguesia; null quando não há dados de cheias no painel ou fora do continente
const SNIAMB = 'https://sniamb.apambiente.pt/';
function floodTxt(pr) {
  if (!pr || !PAR || !PAR.rows.some((r) => r.flood_pct != null)) return null;
  const rp = META.flood && META.flood.rp_years ? `${fmt.n(META.flood.rp_years, 0)} anos` : 'cerca de 100 anos';
  const link = `<a href="${SNIAMB}" target="_blank" rel="noopener">mapa da APA (SNIAmb)</a>`;
  if (pr.flood_pct != null) return `Cheias: ${fmt.n(pr.flood_pct, pr.flood_pct < 1 ? 1 : 0)}% da área da freguesia ${esc(pr.name)} está em zona inundável cartografada pela APA (cheia com período de retorno de ${rp}). A percentagem não diz se a tua casa está dentro: confirma a rua no ${link}, e pergunta ao seguro se cobre inundações.`;
  if (+String(pr.code).slice(0, 2) > 18) return null;          // Madeira e Açores: fora deste serviço
  return `Cheias: a freguesia ${esc(pr.name)} não tem zonas inundáveis cartografadas pela APA. Só estão cartografadas as áreas de risco potencial significativo — não quer dizer risco nulo (ribeiras pequenas e drenagem urbana ficam de fora).`;
}

async function imAnalyse() {
  const v = imRead(), out = $('#im-out');
  const err = [];
  if (!v.dico) err.push('escolhe um concelho da lista');
  if (!qOfMonth(v.date)) err.push('escolhe o mês e o ano da compra');
  else if (v.date > new Date().toISOString().slice(0, 7)) err.push('a data da compra não pode ser no futuro');
  if (!v.price || v.price <= 0) err.push('indica o preço pago');
  if (!v.area || v.area <= 0) err.push('indica a área em m²');
  if (err.length) { out.innerHTML = `<p class="banner">Falta: ${esc(err.join('; '))}.</p>`; return; }
  imSave(v);
  out.innerHTML = '<p class="muted">A calcular…</p>';
  await Promise.all([ensureSeries(), ensurePar(), ensureHist()]);
  const m = BY[v.dico], pr = v.par && PARBY[v.par] ? PARBY[v.par] : null;
  const q0 = qOfMonth(v.date), ppm = v.price / v.area;
  const kindKey = v.kind === 'apt' ? 'apt' : v.kind === 'house' ? 'house' : null;
  // índices disponíveis, por ordem de preferência: com a tipologia indicada, a mediana de venda dessa tipologia no
  // concelho vem primeiro (o €/m² e a sua evolução variam muito com o tamanho da casa)
  const idx = [];
  const typName = TYP_NAMES[v.typ], typSer = typName && HIST.typ && HIST.typ[v.typ] ? HIST.typ[v.typ][v.dico] : null;
  if (typSer) idx.push(['typ', `preço mediano de venda de ${typName} em ${m.name} (INE)`, typSer]);
  if (kindKey && HIST.val[kindKey] && HIST.val[kindKey][v.dico]) idx.push(['type', `avaliação bancária de ${kindKey === 'apt' ? 'apartamentos' : 'moradias'} em ${m.name}`, HIST.val[kindKey][v.dico]]);
  if (HIST.val.all && HIST.val.all[v.dico]) idx.push(['all', `avaliação bancária (todas as casas) em ${m.name}`, HIST.val.all[v.dico]]);
  if (m.series && m.series.price && m.series.price.length) idx.push(['ine', `preço mediano de venda em ${m.name} (INE)`, m.series.price]);
  if (HIST.exist && HIST.exist[v.dico]) idx.push(['exist', `preço mediano de venda de casas existentes em ${m.name} (INE)`, HIST.exist[v.dico]]);
  if (pr && HIST.parish[v.par]) idx.push(['par', `preço mediano de venda na freguesia ${pr.name} (INE)`, HIST.parish[v.par]]);
  if (NAT && NAT.series && NAT.series.hpi) idx.push(['nat', 'índice nacional de preços da habitação', NAT.series.hpi]);
  const ROLL12 = new Set(['typ', 'ine', 'exist', 'par']);
  const res = idx.map(([k, label, ser]) => ({ k, label, ...(serGrowth(ser, q0, ROLL12.has(k)) || {}) })).filter((r) => r.g != null);
  let chartData = null, rentVerdict = null, tenant = null;
  // o índice nacional só serve quando não há nenhum local que cubra a data da compra
  const local = res.filter((r) => r.k !== 'nat');
  const use = local.length ? local : res;
  const main = use.find((r) => r.k !== 'par') || use[0];
  const tiles = [], li = [];
  const tile = (label, val, ctx = '') => `<div class="stat"><span class="muted">${esc(label)}</span><b>${val}</b>${ctx ? `<span class="ctx">${ctx}</span>` : ''}</div>`;
  // 1) preço pago face ao mercado da altura
  const cmp = [];
  const at = (ser) => { if (!ser || !ser.length) return null; const last = ser[ser.length - 1]; return q0 > last[0] ? [last[1], last[0]] : (serVal(ser, q0) ? [serVal(ser, q0), q0] : null); };
  const addCmp = (label, ser) => { const r = at(ser); if (r) cmp.push([r[1] === q0 ? label : `${label} (último publicado, ${qpt(r[1])})`, r[0]]); };
  const trend = HIST.nat && HIST.nat.length ? HIST.nat : m.series.price;
  const add12 = (label, ser) => { const r = at12(ser, q0, trend); if (r) cmp.push([r.proj ? `${label} (projetada a partir de ${qpt(r.proj)})` : label, r.v]); return r; };
  let projTxt = null;
  if (typSer) add12(`mediana de venda de ${typName} no concelho`, typSer);
  const totAt = add12('mediana de venda do concelho', m.series.price);
  if (totAt && totAt.proj) projTxt = `As medianas de venda do INE são das vendas dos 12 meses anteriores, por isso o valor publicado para ${qpt(totAt.proj)} reflete o mercado de meados desse período. Para comparar com ${qpt(q0)}, foram projetadas com a variação anual da mediana ${HIST.nat && HIST.nat.length ? 'nacional' : 'do concelho'} (${totAt.gy != null ? fmt.spct(totAt.gy, 0) : 'sem variação conhecida'}). No teste com o histórico, esta projeção errou em média ~5% num concelho (mais nos pequenos), sem desvio sistemático.`;
  const parR = pr ? add12(`mediana da freguesia ${pr.name}`, HIST.parish[v.par]) : null;
  if (kindKey && HIST.val[kindKey]) addCmp(`avaliação bancária de ${kindKey === 'apt' ? 'apartamentos' : 'moradias'}`, HIST.val[kindKey][v.dico]);
  tiles.push(tile('Preço pago', `${fmt.eur(ppm)}/m²`, `${fmt.eur(v.price)} por ${fmt.n(v.area, v.area % 1 ? 1 : 0)} m², ${qpt(q0)}`));
  // com freguesia e tipologia: a mediana da freguesia ajustada pela diferença de €/m² da tipologia no concelho
  // (o INE não publica tipologia por freguesia); a localização dentro do concelho pesa mais do que o tamanho
  if (parR && typSer) {
    const tq = at12(typSer, q0, trend), cq = at12(m.series.price, q0, trend);
    if (tq && cq) cmp.push([`mediana da freguesia ${pr.name}, ajustada a ${typName}${parR.proj ? ` (projetada a partir de ${qpt(parR.proj)})` : ''}`, parR.v * tq.v / cq.v]);
  }
  // freguesia volátil (poucas vendas): o veredicto usa a tipologia ou o concelho, mais estáveis
  const parOk = !(pr && pr.volatile);
  const ref = (parOk && cmp.find((c) => c[0].includes(', ajustada a '))) || (parOk && cmp.find((c) => c[0].startsWith('mediana da freguesia')))
    || cmp.find((c) => typSer && c[0].startsWith(`mediana de venda de ${typName}`)) || cmp.find((c) => c[0].startsWith('mediana de venda do concelho')) || cmp[0];
  const verdict = ref ? imVerdict(ppm / ref[1] - 1, 'pagaste', ref[0]) : null;
  const strips = [];
  if (cmp.length) strips.push(['Preço pago face às medianas da altura (€/m²)', imStrip(cmp.map(([l, x]) => ({ label: imShort(l), value: x })), { label: 'tu', value: ppm }, null, (x) => fmt.eur(x))]);
  if (cmp.length) li.push(`Na altura da compra (${qpt(q0)}), pagaste ${cmp.map(([l, x]) => `${rel(ppm / x - 1)} da ${l} (${fmt.eur(x)}/m²)`).join('; ')}. Uma diferença grande pode ser só a casa (estado, área, vista, piso) e não um bom ou mau negócio.${pr && pr.volatile ? ` A mediana da freguesia ${pr.name} é muito instável (poucas vendas; está entre as 25% de freguesias que mais oscilam): a comparação com o concelho é mais fiável.` : ''} As medianas do INE são preços de escritura de todas as vendas (incluindo casas antigas ou a precisar de obras) e costumam ficar abaixo dos preços pedidos nos anúncios.${projTxt ? ' ' + projTxt : ''}`);
  else li.push(`Não há medianas publicadas para ${m.name} em ${qpt(q0)} para comparar o preço pago (o INE só publica o preço por concelho desde 2019 e a avaliação bancária onde há avaliações suficientes).`);
  // coeficiente de localização (opcional): só é mostrado e explicado — o zonamento das Finanças não está em dados
  // abertos, por isso não há os Cl das outras zonas da freguesia para o situar nem para ajustar valores
  if (v.cl) li.push(`Coeficiente de localização (Cl) da tua casa: ${fmt.n(v.cl, 2)}. É o fator com que as Finanças valorizam a localização no valor patrimonial tributário (base do IMI): vai de 0,4 a 3,5 (0,35 em habitação dispersa em zonas rurais) e, dentro do mesmo concelho, um Cl mais alto indica uma zona que o fisco considera mais valiosa. Não entra nas contas desta análise: as Finanças não publicam o zonamento em dados abertos, por isso não dá para o comparar com o resto da freguesia — para isso, vê no mapa de zonamento das Finanças o Cl das zonas à volta. É revisto só de tantos em tantos anos e não acompanha o mercado de perto.`);
  // 2) valor hoje
  if (main) {
    const val = v.price * (1 + main.g);
    const vals = use.map((r) => v.price * (1 + r.g));
    const lo = Math.min(...vals), hi = Math.max(...vals);
    // IHPC com média dos últimos 4 trimestres: o índice tem sazonalidade forte (saldos), comparar trimestres soltos distorce
    const H = HIST.hicp || [], avg4 = (q) => { const i = H.findIndex((x) => x[0] === q); return i >= 3 ? H.slice(i - 3, i + 1).reduce((a, x) => a + x[1], 0) / 4 : null; };
    const hl = H.length ? H[H.length - 1] : null, h0 = avg4(q0), h1 = hl ? avg4(hl[0]) : null;
    const infl = h0 && h1 && q0 <= hl[0] ? h1 / h0 - 1 : null;
    const multi = use.length > 1 && !main.recent;
    chartData = { q0, ppm, main, typName, idx: idx.filter(([k]) => k !== 'nat'), mainSer: (idx.find(([k]) => k === main.k) || [])[2], val };
    tiles.push(tile(main.recent ? 'Valor estimado' : `Valor estimado (${qpt(main.to)})`, fmt.eur(val), main.recent ? 'compra recente: ainda sem variação medida' : `${fmt.spct(main.g, 0)} desde a compra${multi ? ` · ${fmt.eur(lo)} a ${fmt.eur(hi)} conforme o índice` : ''}`));
    li.push(main.recent ? `A compra é tão recente como os últimos dados publicados (${qpt(main.to)}): ainda não há valorização medida, por isso o valor estimado é o preço pago.`
      : `Aplicando ao preço pago a variação ${main.label.startsWith('preço') ? 'do' : 'da'} ${main.label} entre ${qpt(main.from)} e ${qpt(main.to)} (${fmt.spct(main.g, 0)}), o valor estimado é ${fmt.eur(val)}${multi ? `; com os outros índices locais fica entre ${fmt.eur(lo)} e ${fmt.eur(hi)} (${use.filter((r) => r !== main).map((r) => `${r.label}, até ${qpt(r.to)}: ${fmt.spct(r.g, 0)}`).join('; ')})` : ''}.${main.k === 'nat' ? ' Não há índice local que cubra a data da compra: usou-se o índice nacional, que pode estar longe do teu concelho.' : ''}${infl != null ? ` Descontada a inflação até ${qpt(hl[0])} (${fmt.spct(infl, 0)}), a valorização real é de ${fmt.spct((1 + main.g) / (1 + infl) - 1, 0)}${hl[0] < main.to ? ` (o índice de preços no consumidor publicado só vai até ${qpt(hl[0])}, por isso este valor real fica um pouco acima do verdadeiro)` : ''}.` : ''}`);
    if (!main.recent) li.push(`${main.roll12 ? `${main.label.startsWith('preço') ? 'O' : 'A'} ${main.label} é a mediana das vendas dos 12 meses anteriores a cada trimestre: a variação foi medida entre as janelas centradas na compra e a última publicada, por isso o valor estimado reflete o mercado de cerca de meio ano antes de ${qpt(main.to)}. ` : ''}Os índices são medianas do que se vendeu ou avaliou em cada trimestre, não a mesma casa: se mudar o tipo de casas transacionadas (mais pequenas, mais novas, noutra zona do concelho), a mediana mexe-se mais ou menos do que uma casa concreta. ${typSer ? `Por isso se usa a mediana de ${typName}: casas grandes e pequenas valorizaram de forma diferente.` : 'Indicar a tipologia (T0/T1 … T4+) torna a estimativa mais próxima da tua casa: casas grandes e pequenas valorizaram de forma diferente.'} Vendas recentes de casas parecidas na tua rua são a melhor referência.`);
    const fcg = kindKey && m[`${kindKey}_fc_growth_12m`] != null ? [m[`${kindKey}_fc_growth_12m`], m[`${kindKey}_fc_lo80`], m[`${kindKey}_fc_hi80`], kindKey === 'apt' ? 'a avaliação bancária de apartamentos' : 'a avaliação bancária de moradias', m[kindKey === 'apt' ? 'val_apt' : 'val_house']]
      : m.fc_growth_12m != null ? [m.fc_growth_12m, m.fc_lo80, m.fc_hi80, 'o preço mediano de venda', m.nowcast_price ?? m.price] : null;
    if (fcg) {
      const [g, lo80, hi80, what, base] = fcg;
      tiles.push(tile('Previsão 12 meses (concelho)', fmt.spct(g), lo80 != null && base ? `80%: ${fmt.spct(lo80 / base - 1)} a ${fmt.spct(hi80 / base - 1)} · ${esc(what.replace(/^(a|o) /, ''))}` : esc(what)));
      li.push(`Para os próximos 12 meses, o modelo prevê ${fmt.spct(g)} para ${what} em ${m.name}${lo80 != null && base ? ` (intervalo de 80%: ${fmt.spct(lo80 / base - 1)} a ${fmt.spct(hi80 / base - 1)})` : ''} — é uma previsão para o concelho, não para a tua casa, e erra (ver "Perspetivas").`);
    }
    // 3) crédito e esforço
    const rate = v.rate != null ? v.rate : affRate();
    let pay = null;
    if (v.loan && v.loan > 0 && v.years) {
      pay = annuity(v.loan, rate, v.years);
      const payS = annuity(v.loan, rate + 2, v.years);
      tiles.push(tile('Prestação', `${fmt.eur(pay)}/mês`, `${fmt.n(rate, 2)}% · ${fmt.n(v.years, 0)} anos · com +2 p.p.: ${fmt.eur(payS)}`));
      if (v.income) {
        const e = pay / v.income, eS = payS / v.income;
        tiles.push(tile('Taxa de esforço', fmt.pct(e, 0), `do rendimento líquido · com +2 p.p.: ${fmt.pct(eS, 0)}`));
        const eB = annuity(v.loan, rate + BDP.shock, v.years) / v.income;
        li.push(`A prestação de ${fmt.eur(pay)}/mês leva ${fmt.pct(e, 0)} do rendimento líquido que indicaste. Na regra do Banco de Portugal para créditos novos (desde agosto de 2026: prestação com a taxa +${fmt.n(BDP.shock, 1)} p.p. até 45% do rendimento líquido), daria ${fmt.pct(eB, 0)}${eB > BDP.dsti ? ' — acima do limite: hoje, um crédito assim só passaria como exceção' : e > 0.35 ? ' — dentro do limite, mas pesada' : ' — dentro do limite'}. Com a taxa 2 p.p. acima, seriam ${fmt.eur(payS)} (${fmt.pct(eS, 0)}).${v.rate == null ? ` Taxa usada: ${fmt.n(rate, 2)}%, a taxa atual estimada da calculadora "Comprar casa" (última taxa média dos novos créditos à habitação, BCE, ajustada à Euribor mais recente), porque não indicaste a tua.` : ''}`);
      }
      li.push(`Valor estimado face ao crédito em dívida: ${fmt.pct(v.loan / val, 0)} (quanto do valor da casa ainda é do banco).`);
    }
    // 4) arrendamento
    // renda da freguesia: atualizada para o ano da do concelho com a variação do concelho (a da freguesia sai
    // com um ano de atraso) e escalada a faixa 25%–75% do concelho pela relação freguesia/concelho
    const rs = (m.series && m.series.rent) || [], rLast = rs.length ? rs[rs.length - 1] : null;
    const rAt = (y) => { const r = rs.find((x) => +String(x[0]).slice(0, 4) === +y); return r ? r[1] : null; };
    const usePar = pr && pr.rent != null && m.rent != null;
    const parUp = usePar && rLast && pr.rent_year && +String(rLast[0]).slice(0, 4) > pr.rent_year && rAt(pr.rent_year) ? m.rent / rAt(pr.rent_year) : 1;
    const rm2 = usePar ? pr.rent * parUp : m.rent;
    const bandF = usePar ? rm2 / m.rent : 1;
    if (rm2 != null) {
      // o INE não publica rendas por tipologia: com a tipologia indicada, ajusta-se a renda por m² pela diferença de
      // €/m² entre essa tipologia e o total nas vendas do concelho (aproximação, dita no texto)
      const tLast = typSer && typSer.length ? typSer[typSer.length - 1] : null, tTot = tLast ? serVal(m.series.price, tLast[0]) : null;
      const tf = tLast && tTot ? tLast[1] / tTot : 1;
      const rentHome = rm2 * v.area * tf, rLo = m.rent_q1 != null ? m.rent_q1 * v.area * tf * bandF : null, rHi = m.rent_q3 != null ? m.rent_q3 * v.area * tf * bandF : null;
      const parTxt = usePar ? ` Renda da freguesia ${pr.name}: ${fmt.eur2(pr.rent)}/m² em ${pr.rent_year}${parUp !== 1 ? `, atualizada para ${String(rLast[0]).slice(0, 4)} com a variação do concelho (${fmt.spct(parUp - 1, 0)}): ${fmt.eur2(rm2)}/m²` : ''}${pr.rent_contracts != null && pr.rent_contracts < 100 ? ` — só ${fmt.n(pr.rent_contracts, 0)} novos contratos nesse ano, por isso a mediana é pouco fiável` : ''}; com a renda do concelho (${fmt.eur2(m.rent)}/m²) seriam ${fmt.eur(m.rent * v.area * tf)}/mês. A faixa 25%–75% é a do concelho, escalada na proporção freguesia/concelho.` : '';
      const big = v.area > 120;
      const tfTxt = tf !== 1 ? ` O INE não publica rendas por tipologia: como nas vendas do concelho o €/m² de ${typName} está ${rel(tf - 1)} do total (${qpt(tLast[0])}), a renda por m² foi ajustada na mesma proporção — é uma aproximação.` : '';
      const rent = v.rent || rentHome;
      const months = 12 - (v.vac ?? 1);
      const gross = rent * months;
      // IMI: o indicado; senão VPT × taxa do concelho (AT); sem VPT, a taxa sobre o preço (por excesso: o VPT
      // costuma ficar abaixo do preço de mercado). Sem taxa publicada, 0,3% (a mínima legal).
      const imiRate = m.imi_rate ?? 0.003, imiV = v.imi ?? (v.vpt ? v.vpt * imiRate : v.price * imiRate);
      const imiTxt = v.imi != null ? '' : ` IMI: ${fmt.eur(imiV)}/ano = ${v.vpt ? `VPT de ${fmt.eur(v.vpt)}` : 'preço pago'} × ${imiPct(imiRate)}${m.imi_rate != null ? ` (taxa de ${m.name} para o IMI de ${m.imi_year}, cobrado em ${m.imi_year + 1}; Finanças${m.imi_parish_rates ? '; há taxas diferentes em algumas freguesias' : ''})` : m.imi_parish_rates ? ` (taxa mínima legal: em ${m.name} a taxa varia conforme a freguesia — vê a tua nas Finanças)` : ' (taxa mínima legal; sem a taxa do concelho)'}${v.vpt ? '' : ' — por excesso: o IMI incide sobre o VPT da caderneta, em regra abaixo do preço; indica-o para o valor certo'}${m.imi_ded_1 && m.imi_ded_2 && m.imi_ded_3 ? `; com dependentes, o IMI familiar desconta ${fmt.eur(m.imi_ded_1)} (1), ${fmt.eur(m.imi_ded_2)} (2) ou ${fmt.eur(m.imi_ded_3)} (3 ou mais)` : ''}.`;
      const costs = imiV + (v.condo ?? (v.kind === 'house' ? 0 : 25)) * 12 + (v.ins ?? 150) + (v.maint ?? 5) / 100 * rent * 12;
      const taxR = (v.tax ?? 25) / 100, tax = Math.max(0, gross - costs) * taxR, net = gross - costs - tax;
      if (rLo && rHi) strips.push([`Renda para ${fmt.n(v.area, v.area % 1 ? 1 : 0)} m²: faixa central dos novos contratos ${usePar ? 'na freguesia (estimada)' : 'no concelho'} (€/mês)`,
        imStrip([{ label: 'mediana', value: rentHome }], v.rent ? { label: 'a tua', value: v.rent } : null, [rLo, rHi], (x) => fmt.eur(x))]);
      if (v.rent) rentVerdict = imVerdict(v.rent / rentHome - 1, 'a tua renda está', 'renda mediana de novos contratos');
      tiles.push(tile('Renda de mercado (estimada)', `${fmt.eur(rentHome)}/mês`, `${pr && pr.rent != null ? `freguesia ${esc(pr.name)}` : `concelho`}, novos contratos${tf !== 1 ? `, ajustada a ${typName}` : ''}${rLo ? ` · 25%–75%: ${fmt.eur(rLo)}–${fmt.eur(rHi)}` : ''}${big ? ' · casa grande: a renda real tende a ficar abaixo' : ''}`));
      tiles.push(tile('Rendibilidade', `${fmt.pct(gross / val, 1)} bruta`, `${fmt.pct(net / val, 1)} líquida de custos e IRS · ${fmt.pct(net / v.price, 1)} sobre o preço pago`));
      li.push(`${v.rent ? `A renda que indicaste (${fmt.eur(v.rent)}/mês) está ${rel(v.rent / rentHome - 1)} da renda mediana de novos contratos para ${fmt.n(v.area, v.area % 1 ? 1 : 0)} m² (${fmt.eur(rentHome)}).` : `Arrendada, a casa renderia cerca de ${fmt.eur(rentHome)}/mês (renda mediana de novos contratos${pr && pr.rent != null ? ' da freguesia' : ' do concelho'} × área${rLo ? `; ${usePar ? 'na freguesia (estimativa)' : 'no concelho'}, 25% dos novos contratos ficam abaixo de ${fmt.eur(rLo)} e 25% acima de ${fmt.eur(rHi)} para esta área` : ''}).`} Com ${fmt.n(v.vac ?? 1, 0)} ${(v.vac ?? 1) === 1 ? 'mês' : 'meses'} vazio por ano, custos de ${fmt.eur(costs)}/ano (IMI, condomínio, seguro, manutenção) e IRS de ${fmt.n(v.tax ?? 25, 0)}% sobre o rendimento depois de custos, ficam ${fmt.eur(net)}/ano líquidos (${fmt.pct(net / val, 1)} do valor estimado).${pay ? ` Face à prestação, o saldo mensal seria de ${net / 12 - pay < 0 ? '−' : '+'}${fmt.eur(Math.abs(net / 12 - pay))} (${net / 12 - pay >= 0 ? 'a renda paga a prestação' : 'a renda não chega para a prestação'}).` : ''} A taxa do IRS sobre rendas depende do contrato e das opções fiscais: confirma com as Finanças ou um contabilista.${imiTxt}${parTxt}${tfTxt} A renda estimada é proporcional à área: anexos, garagem ou arrumos contados como área habitável inflacionam-na, e casas grandes costumam ter renda por m² mais baixa do que a mediana.${big ? ` Com ${fmt.n(v.area, 0)} m², esta casa é bem maior do que a maioria das que se arrendam, de onde vem a mediana por m²: conta com uma renda mais perto da parte de baixo da faixa${rLo ? ` (${fmt.eur(rLo)})` : ''} do que da mediana.` : ''} As rendas do INE são as dos contratos declarados às Finanças, que costumam ficar abaixo dos valores pedidos nos anúncios.`);
      tenant = imTenants(v.rent || rentHome, !!v.rent, m, pr);
      const be = (rate / 100 + 0.013) - (rentHome * 12) / val;
      const own = rate / 100 + 0.013, ry = (rentHome * 12) / val;
      li.push(`Comprar vs arrendar hoje, para esta casa: ser dono custa cerca de ${fmt.pct(own, 1)} do valor por ano (juros de ${fmt.n(rate, 2)}% + ~1,3% de IMI e manutenção) e arrendar a mesma casa custaria ${fmt.pct(ry, 1)} do valor por ano (${fmt.eur(rentHome)}/mês). ${be <= 0
        ? `Como a renda custa mais do que ser dono, comprar sai mais barato mesmo que a casa não valorize — só deixaria de compensar se desvalorizasse mais de ${fmt.pct(-be, 1)} por ano.`
        : `Como ser dono custa mais do que a renda, comprar só compensa se a casa valorizar mais de ${fmt.pct(be, 1)} por ano.`} Conta simplificada: assume que o dinheiro da entrada renderia a mesma taxa e não inclui IMT, imposto do selo nem escritura.`);
    } else li.push(`Não há renda publicada para ${m.name}: sem estimativa de arrendamento.`);
  } else li.push(`Não há índices de preços para ${m.name} que cubram ${qpt(q0)}: sem estimativa de valor.`);
  const flTxt = floodTxt(pr);
  if (flTxt) li.push(flTxt);
  if (pr && pr.bld_old_share != null) li.push(`Edifícios na freguesia ${esc(pr.name)} (Censos 2021): ${fmt.pct(pr.bld_old_share, 0)} construídos antes de 1961 e ${fmt.pct(pr.bld_repair_share, 0)} com necessidades médias ou profundas de reparação (no país: 23% e 14%).`);
  const inputs = [`${esc(m.name)}${pr ? `, ${esc(pr.name)}` : ''}`, `compra em ${esc(monthTxt(v.date))}`, `${fmt.eur(v.price)}`, `${fmt.n(v.area, v.area % 1 ? 1 : 0)} m²`,
    v.kind === 'apt' ? 'apartamento' : v.kind === 'house' ? 'moradia' : null, typName || null, v.cl ? `Cl ${fmt.n(v.cl, 2)}` : null].filter(Boolean).join(' · ');
  out.innerHTML = `<p class="muted">Dados: ${inputs}. Calculado em ${new Date().toISOString().slice(0, 10)} com os dados do painel de ${META.built_at.slice(0, 10)}.</p>
    ${verdict || rentVerdict ? `<div class="im-verdicts">${[verdict, rentVerdict].filter(Boolean).join('')}</div>` : ''}
    <div class="stats">${tiles.join('')}</div>
    ${chartData ? `<div class="chart-cap"><span>Onde estava e onde está: o teu imóvel face às medianas locais (€/m²)</span></div><div id="im-chart" class="chart tall"></div>
      <p class="muted">Linha laranja: o teu €/m² na compra, atualizado com ${chartData.main.label.startsWith('preço') ? 'o' : 'a'} ${esc(chartData.main.label)} — uma estimativa, não o valor real da casa. Linhas azul e cinzentas: medianas do mercado local.</p>` : ''}
    ${strips.map(([t, h]) => `<p class="muted" style="margin:14px 0 0"><b>${esc(t)}</b></p>${h}`).join('')}
    ${tenant || ''}
    <ul class="read">${li.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    <div class="disclaimer">${IM_DISCLAIMER}</div>
    <p class="noprint"><button type="button" class="btn" id="im-print">Imprimir análise</button></p>`;
  imLast = chartData;
  layoutStrips(out);
  if (chartData) try { imChart('im-chart', chartData); } catch (e) { console.error('gráfico do imóvel:', e); }
}
function imTenants(rent, isUser, m, pr) {
  const fit = (e) => (e <= 0.35 ? ['comportável', 'neutral'] : e <= 0.5 ? ['pesado', 'neutral'] : ['não suporta', 'neutral']);
  const prof = [];
  if (pr && pr.irs_median) prof.push([`1 pessoa com o rendimento mediano da freguesia (IRS, após imposto, ${pr.irs_year})`, pr.irs_median / 12]);
  if (m.irs_median) {
    prof.push([`1 pessoa com o rendimento mediano do concelho (IRS, após imposto, ${m.irs_year})`, m.irs_median / 12]);
    prof.push(['casal com 2 rendimentos medianos do concelho (IRS)', (2 * m.irs_median) / 12]);
  }
  if (m.income) {
    prof.push([`1 trabalhador com o salário médio do concelho (bruto, ${String(m.income_year).slice(0, 4)})`, m.income]);
    prof.push(['casal com 2 salários médios do concelho (bruto)', 2 * m.income]);
  }
  const rows = prof.map(([l, inc]) => { const e = rent / inc, [t] = fit(e); return `<tr><td>${esc(l)}</td><td>${fmt.eur(inc)}</td><td>${fmt.pct(e, 0)}</td><td>${e <= 0.35 ? '✓ ' : e <= 0.5 ? '~ ' : '✗ '}${t}</td></tr>`; }).join('');
  const need35 = rent / 0.35, s35 = shareAbove(m, rent * 12 / 0.35), s50 = shareAbove(m, rent * 12 / 0.5);
  const okProf = prof.filter(([, inc]) => rent / inc <= 0.35).map(([l]) => l.split(' (')[0]);
  const li = [];
  if (s35) li.push(`Para a renda não passar de 35% do rendimento bruto, o agregado precisa de ganhar pelo menos ${fmt.eur(rent * 12 / 0.35)}/ano (${fmt.eur(need35)}/mês brutos). Em ${m.name}, ${s35.exact ? 'cerca de' : 'no máximo'} ${fmt.pct(s35.v, 0)} dos agregados fiscais declararam esse rendimento em ${m.tax_hh_year}${s50 ? `; aceitando até 50%, ${s50.exact ? 'cerca de' : 'no máximo'} ${fmt.pct(s50.v, 0)}` : ''} (${fmt.n(m.tax_hh_total, 0)} agregados; estimativa por escalões de rendimento do INE).`);
  const act = [];
  if (pr && pr.rent_contracts != null) act.push(`${fmt.n(pr.rent_contracts, 0)} novos contratos de arrendamento na freguesia em ${pr.rent_year ?? '—'}${pr.rent_g3y != null ? ` (renda ${fmt.spct(pr.rent_g3y, 0)} em 3 anos)` : ''}`);
  if (m.rent_contracts != null) act.push(`${fmt.n(m.rent_contracts, 0)} no concelho em ${m.rent_contracts_year}${m.rent_contracts_growth != null ? ` (${fmt.spct(m.rent_contracts_growth, 0)} num ano)` : ''}`);
  if (m.migration_balance != null) act.push(`saldo migratório de ${m.migration_balance >= 0 ? '+' : ''}${fmt.n(m.migration_balance, 0)} pessoas/ano`);
  if (pr && pr.vacant_share != null) act.push(`${fmt.pct(pr.vacant_share, 0)} de casas vagas na freguesia em 2021`);
  else if (m.vacant_share != null) act.push(`${fmt.pct(m.vacant_share, 0)} de casas vagas no concelho em 2021`);
  if (m.guests_al_share != null && m.guests_12m != null) act.push(`${fmt.n(m.guests_12m / 1000, 0)} mil hóspedes turísticos num ano (${fmt.pct(m.guests_al_share, 0)} em alojamento local)`);
  if (pr && pr.n_school != null) act.push(`na freguesia, no OpenStreetMap: ${fmt.n(pr.n_school, 0)} escolas, ${fmt.n(pr.n_health, 0)} unidades de saúde e ${fmt.n(pr.n_station, 0)} estações de comboio ou metro`);
  if (pr && pr.al_n != null) act.push(`${fmt.n(pr.al_n, 0)} registos de alojamento local na freguesia${pr.al_per_100 != null ? ` (${fmt.n(pr.al_per_100, 1)} por 100 casas; registado não quer dizer ativo)` : ''}`);
  if (act.length) li.push(`Procura local: ${act.join('; ')}.`);
  const v35 = s35 ? s35.v : null;
  const verdict = okProf.length && (v35 == null || v35 >= 0.3)
    ? `Viável: a renda cabe em 35% do rendimento de ${okProf.join(', ')}${v35 != null ? `, e de ${s35.exact ? 'cerca de' : 'até'} ${fmt.pct(v35, 0)} dos agregados do concelho` : ''}.`
    : okProf.length || (v35 != null && v35 >= 0.15)
      ? `Apertada: só ${okProf.length ? okProf.join(', ') : 'os agregados de rendimento mais alto'}${v35 != null ? ` (${s35.exact ? 'cerca de' : 'até'} ${fmt.pct(v35, 0)} dos agregados do concelho)` : ''} pagam esta renda sem passar de 35% do rendimento.`
      : `Difícil para quem vive e trabalha no concelho: nenhum dos perfis locais típicos paga esta renda sem passar de 35% do rendimento${v35 != null ? `, e só ${s35.exact ? 'cerca de' : 'até'} ${fmt.pct(v35, 0)} dos agregados do concelho o conseguem` : ''}.`;
  li.push('Os inquilinos podem vir de fora do concelho (estudantes, quem muda de cidade, estrangeiros) e ter rendimentos diferentes destes. Os rendimentos do IRS e os escalões são de há 1–2 anos.');
  return `<h3 style="margin-top:18px">Quem consegue pagar ${isUser ? 'a tua renda' : 'a renda de mercado'} (${fmt.eur(rent)}/mês)? ${info('tenants')}</h3>
    <p class="im-verdict">${pill('neutral', verdict.split(':')[0])} <span>${esc(verdict.split(': ').slice(1).join(': '))}</span></p>
    ${rows ? `<div class="table-wrap"><table class="ol-table"><thead><tr><th>Perfil de inquilino</th><th>Rendimento/mês</th><th>A renda pesa</th><th>Leitura (≤35% comportável, ≤50% pesado)</th></tr></thead><tbody>${rows}</tbody></table></div>` : ''}
    <ul class="read">${li.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
}
// "alinhado / acima / abaixo": ±10% alinhado; 10–25% acima/abaixo; mais de 25% bem acima/abaixo
function imVerdict(d, who, refLabel) {
  const a = Math.abs(d);
  const txt = a <= 0.10 ? 'alinhado com o mercado' : `${a > 0.25 ? 'bem ' : ''}${d > 0 ? 'acima' : 'abaixo'} do mercado`;
  const band = 'neutral';               // neutro: pagar acima ou abaixo não é, por si, bom ou mau
  const arrow = a <= 0.10 ? '≈' : d > 0 ? '▲' : '▼';
  return `<p class="im-verdict">${pill(band, `${arrow} ${txt}`)} <span>${esc(who.charAt(0).toUpperCase() + who.slice(1))} ${fmt.spct(d, 0)} face à ${esc(refLabel)}.</span></p>`;
}
const TYP_NAMES = { t01: 'T0/T1', t2: 'T2', t3: 'T3', t4: 'T4+' };
const imShort = (l) => l.replace('mediana de venda do concelho', 'concelho').replace(/^mediana da freguesia .*?, ajustada a (\S+)/, 'freguesia $1').replace(/^mediana de venda de (T\S+) no concelho/, '$1 concelho').replace(/^mediana da freguesia .*?(\(|$)/, 'freguesia $1')
  .replace(/^avaliação bancária de /, 'aval. ').replace(/\s*\(último publicado, (.*)\)/, ' ($1)').replace(/\s*\(projetada a partir de .*\)/, ' (proj.)').replace(/\s+\($/, '').trim();
// faixa horizontal: pontos de referência (traço + etiqueta em baixo), o teu valor (círculo + etiqueta em cima), banda opcional
function imStrip(refs, you, band, f) {
  const vals = [...refs.map((r) => r.value), ...(you ? [you.value] : []), ...(band || [])];
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = (hi - lo) * 0.15 || hi * 0.1; lo -= pad; hi += pad;
  const pos = (x) => ((x - lo) / (hi - lo)) * 100, clamp = (x) => Math.max(6, Math.min(94, x));
  // etiquetas por baixo da linha: cada uma vai para a primeira fila onde não se sobrepõe às vizinhas
  // (largura estimada pelo n.º de caracteres, ~1,1% da faixa por carácter)
  const labs = [...(band ? [['25%', band[0]], ['75%', band[1]]] : []), ...refs.map((r) => [r.label, r.value])]
    .map(([l, x]) => ({ text: `${l}: ${f(x)}`, at: clamp(pos(x)) })).sort((p, q) => p.at - q.at);
  const rows = [];
  labs.forEach((l) => {
    const half = l.text.length * 0.55;
    let r = rows.findIndex((end) => end < l.at - half);
    if (r < 0) { rows.push(0); r = rows.length - 1; }
    rows[r] = l.at + half; l.row = r;
  });
  const top = (r) => 46 + r * 14;
  return `<div class="strip" style="height:${top(Math.max(rows.length, 1)) + 4}px" role="img" aria-label="${esc([...refs.map((r) => `${r.label} ${f(r.value)}`), ...(you ? [`${you.label} ${f(you.value)}`] : [])].join(', '))}">
    <span class="track"></span>
    ${band ? `<span class="band" style="left:${pos(band[0])}%;width:${pos(band[1]) - pos(band[0])}%"></span>` : ''}
    ${refs.map((r) => `<span class="pt" style="left:${pos(r.value)}%"></span>`).join('')}
    ${labs.map((l) => `<span class="lab" style="left:${l.at}%;top:${top(l.row)}px">${esc(l.text)}</span>`).join('')}
    ${you ? `<span class="pt you" style="left:${pos(you.value)}%"></span><span class="lab top" style="left:${clamp(pos(you.value))}%"><b>${esc(you.label)}: ${esc(f(you.value))}</b></span>` : ''}
  </div>`;
}
// Depois de desenhadas, as etiquetas são medidas: ficam dentro da faixa e vão para a primeira fila livre
// (no telemóvel a faixa é estreita e as etiquetas de valores próximos sobrepunham-se).
function layoutStrips(root = document) {
  root.querySelectorAll('.strip').forEach((st) => {
    const W = st.clientWidth; if (!W) return;
    const fit = (el) => { el.dataset.at ??= el.style.left; const w = el.offsetWidth, x = Math.max(w / 2, Math.min(W - w / 2, (parseFloat(el.dataset.at) / 100) * W)); el.style.left = `${x}px`; return [x - w / 2, x + w / 2]; };
    st.querySelectorAll('.lab.top').forEach(fit);
    const labs = [...st.querySelectorAll('.lab:not(.top)')].map((el) => ({ el, r: fit(el) })).sort((a, b) => a.r[0] - b.r[0]);
    const rows = [];
    labs.forEach((l) => {
      let r = rows.findIndex((end) => end + 6 < l.r[0]);
      if (r < 0) { rows.push(0); r = rows.length - 1; }
      rows[r] = l.r[1]; l.el.style.top = `${46 + r * 14}px`;
    });
    st.style.height = `${46 + Math.max(rows.length, 1) * 14 + 4}px`;
  });
}
window.addEventListener('resize', () => layoutStrips($('#im-out') || document));
let imLast = null;
function imChart(id, D) {
  const txt = css('--muted'), line = css('--line');
  const qi = (q) => +q.slice(0, 4) * 4 + +q.slice(-1) - 1;
  const start = qi(D.q0) - 12;
  const names = { typ: `Mediana de venda, ${D.typName || 'tipologia'} (concelho, INE)`, exist: 'Mediana de venda, casas existentes (concelho, INE)', type: 'Avaliação bancária do tipo de casa (concelho)', all: 'Avaliação bancária, todas as casas (concelho)', ine: 'Mediana de venda (concelho, INE)', par: 'Mediana de venda (freguesia, INE)' };
  const mk = D.idx.filter(([, , ser]) => ser && ser.length).map(([k, , ser]) => ({ k, name: names[k] || k, data: ser.filter((r) => qi(r[0]) >= start) }));
  const ms = D.mainSer || [];
  // índice de 12 meses: a base é a janela centrada na compra (ver at12), por isso a linha só segue o índice a
  // partir de q0+2; antes disso é só o ponto da compra
  const b0 = D.main.roll12 ? D.main.v0 : (ms.find((r) => r[0] === D.q0) || [])[1], from = D.main.roll12 ? qAdd(D.q0, 2) : D.q0;
  const yours = b0 ? [...(D.main.roll12 ? [[D.q0, Math.round(D.ppm)]] : []), ...ms.filter((r) => r[0] >= from).map((r) => [r[0], Math.round(D.ppm * r[1] / b0)])] : [[D.q0, Math.round(D.ppm)]];
  const cats = [...new Set([...mk.flatMap((s) => s.data.map((r) => r[0])), ...yours.map((r) => r[0])])].sort();
  const toMap = (arr) => new Map(arr.map((r) => [r[0], r[1]]));
  const series = mk.map((s) => {
    const mp = toMap(s.data), primary = s.k === D.main.k;
    return { name: s.name, type: 'line', showSymbol: false, connectNulls: true, data: cats.map((c) => (mp.has(c) ? mp.get(c) : null)),
      lineStyle: { width: primary ? 2 : 1.5, type: primary ? 'solid' : 'dashed', color: primary ? css('--s1') : txt }, itemStyle: { color: primary ? css('--s1') : txt } };
  });
  const ym = toMap(yours), last = yours[yours.length - 1][0];
  series.push({ name: 'O teu imóvel (estimado)', type: 'line', connectNulls: true, symbol: 'circle', lineStyle: { width: 2.5, color: css('--s2') }, itemStyle: { color: css('--s2'), borderColor: css('--card'), borderWidth: 2 },
    data: cats.map((c) => (ym.has(c) ? { value: ym.get(c), symbolSize: c === D.q0 || c === last ? 10 : 0,
      label: { show: c === D.q0 || c === last, position: 'top', color: css('--fg'), fontSize: 11, formatter: c === D.q0 ? `Compra: ${fmt.eur(ym.get(c))}` : `Hoje (est.): ${fmt.eur(ym.get(c))}` } } : null)) });
  freshChart(id).setOption({
    animation: false,
    grid: { left: 8, right: 70, top: 56, bottom: 24, containLabel: true },
    legend: { top: 0, left: 0, textStyle: { color: txt, fontSize: 11 } },
    tooltip: { trigger: 'axis', confine: true, formatter: (ps) => `<b>${esc(qpt(ps[0].axisValue))}</b><br>` + ps.filter((p) => p.value != null && (typeof p.value !== 'object' || p.value.value != null))
      .map((p) => `${p.marker} ${esc(p.seriesName)}: <b>${fmt.eur(typeof p.value === 'object' ? p.value.value : p.value)}/m²</b>`).join('<br>') },
    xAxis: { type: 'category', data: cats, axisLabel: { color: txt, formatter: qpt }, axisLine: { lineStyle: { color: line } } },
    yAxis: { type: 'value', scale: true, axisLabel: { color: txt, formatter: (x) => fmt.eur(x) }, splitLine: { lineStyle: { color: line } } },
    series,
  }, true);
}
const imiPct = (r) => `${(r * 100).toLocaleString('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 3 })}%`;
const IM_DISCLAIMER = '⚠ <b>Estimativa estatística, não vinculativa.</b> Isto não é uma avaliação imobiliária nem aconselhamento financeiro, fiscal ou jurídico. Os números aplicam medianas e índices oficiais (INE, BCE, Eurostat) ao preço que indicaste: não conhecem o estado, a localização exata, a vista, o piso, as obras nem o mercado da tua rua, que podem afastar o valor real muito destes valores. Para decisões (vender, pedir ou renegociar crédito, partilhas, impostos) consulta um perito avaliador registado na CMVM, o teu banco ou um contabilista. Os dados que introduzes ficam só neste browser: nada é enviado.';
// ---------- arrendar: onde a renda cabe no rendimento do utilizador
const RENT_KEY = 'imopt.rent.v1';
let RENTU = { inc: null, area: 70, lim: 35, cur: null };
function rentApply() {
  MUNIS.forEach((m) => { m.rent_user = RENTU.inc && m.rent != null ? (m.rent * RENTU.area) / RENTU.inc : null; });
  if (GEO) GEO.features.forEach((f) => { const m = BY[f.properties.dico]; f.properties.ru = m ? m.rent_user ?? null : null; });
  if (MAP && MAP.getSource('c')) MAP.getSource('c').setData(GEO);
}
function rentRender() {
  const f = $('#rent-form'), num = (k) => { const x = parseFloat(String(f[k].value).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(x) ? x : null; };
  RENTU = { inc: num('inc'), area: num('area') || 70, lim: num('lim') || 35, cur: num('cur') };
  try { localStorage.setItem(RENT_KEY, JSON.stringify(RENTU)); } catch { /* */ }
  rentApply();
  if ($('#metric').value === 'ru') updateMetric();
  const out = $('#rent-out'), parts = [];
  if (RENTU.cur) {
    const up = RENTU.cur * RENT_COEF.value;
    parts.push(`<p class="verdict">Se já arrendas: em ${RENT_COEF.year} o senhorio pode subir a renda no máximo <b>${fmt.spct(RENT_COEF.value - 1, 2)}</b> (coeficiente legal do INE, ${fmt.n(RENT_COEF.value, 4)}), se o contrato não previr outra forma de atualização: de ${fmt.eur(RENTU.cur)} para até <b>${fmt.eur(up)}/mês</b> (+${fmt.eur(up - RENTU.cur)}). A subida tem de ser comunicada por escrito com pelo menos 30 dias de antecedência e só pode acontecer um ano depois do início do contrato ou da última atualização.</p>`);
  }
  if (!RENTU.inc) { out.innerHTML = parts.join('') + '<p class="muted">Indica o rendimento líquido do agregado para ver onde a renda cabe.</p>'; return; }
  const lim = RENTU.lim / 100, ok = MUNIS.filter((m) => m.rent_user != null);
  const fit = ok.filter((m) => m.rent_user <= lim), tight = ok.filter((m) => m.rent_user > lim && m.rent_user <= 0.5), no = ok.filter((m) => m.rent_user > 0.5);
  const q1fit = ok.filter((m) => m.rent_user > lim && m.rent_q1 != null && (m.rent_q1 * RENTU.area) / RENTU.inc <= lim);
  const row = (m) => `<tr><td>${lnk(m.dico, m.name)}${m.volatile ? ' <span class="muted">⚠</span>' : ''}</td><td>${fmt.eur(m.rent * RENTU.area)}</td><td>${fmt.pct(m.rent_user, 0)}</td><td>${m.rent_q1 != null ? fmt.eur(m.rent_q1 * RENTU.area) : '—'}</td><td>${m.rent_growth_1y != null ? fmt.spct(m.rent_growth_1y, 0) : '—'}</td><td>${m.rent_contracts != null ? fmt.n(m.rent_contracts, 0) : '—'}</td></tr>`;
  const big = (arr) => arr.filter((m) => (m.rent_contracts ?? 0) >= 100).sort((a, b) => b.rent_user - a.rent_user);
  parts.push(`<p class="verdict">Para ${fmt.n(RENTU.area, 0)} m² e ${fmt.eur(RENTU.inc)}/mês, a renda mediana dos novos contratos fica até ${fmt.n(RENTU.lim, 0)}% do rendimento em <b>${fit.length} de ${ok.length}</b> concelhos; entre ${fmt.n(RENTU.lim, 0)}% e 50% em ${tight.length}; acima de 50% em ${no.length}.${q1fit.length ? ` Em mais ${q1fit.length}, só a parte mais barata do mercado (os 25% de contratos com renda mais baixa) cabe no limite.` : ''}</p>
    <p class="aff-map"><button type="button" class="btn" data-m="ru">Ver no mapa</button></p>
    ${big(fit).length ? `<p class="muted"><b>Onde cabe</b> (concelhos com pelo menos 100 novos contratos por ano, do mais caro para o mais barato)</p><div class="table-wrap"><table class="ol-table"><thead><tr><th>Concelho</th><th>Renda mediana</th><th>Do rendimento</th><th>25% mais baratos até</th><th>Renda num ano</th><th>Contratos/ano</th></tr></thead><tbody>${big(fit).slice(0, 25).map(row).join('')}</tbody></table></div>` : ''}
    ${big(tight).length ? `<details><summary class="muted">Onde aperta (${fmt.n(RENTU.lim, 0)}–50%)</summary><div class="table-wrap"><table class="ol-table"><thead><tr><th>Concelho</th><th>Renda mediana</th><th>Do rendimento</th><th>25% mais baratos até</th><th>Renda num ano</th><th>Contratos/ano</th></tr></thead><tbody>${big(tight).slice(0, 40).map(row).join('')}</tbody></table></div></details>` : ''}
    <ul class="read muted"><li>Renda: mediana dos novos contratos de arrendamento por m² (INE, ${String((ok.find((m) => m.rent_year) || {}).rent_year || '').slice(0, 4)}) × a área. São contratos declarados às Finanças, que costumam ficar abaixo dos preços pedidos nos anúncios, e são de há cerca de um ano — entretanto as rendas subiram (ver a coluna "Renda num ano").</li><li>${fmt.n(RENTU.lim, 0)}% do rendimento líquido é uma referência comum para a renda caber com o resto das despesas; não é uma regra legal. Na ficha de cada concelho e no mapa por freguesias há a renda por freguesia, onde o INE a publica.</li></ul>`);
  out.innerHTML = parts.join('');
}
function initRent() {
  const f = $('#rent-form');
  try { const v = JSON.parse(localStorage.getItem(RENT_KEY) || 'null'); if (v) { RENTU = { ...RENTU, ...v }; ['inc', 'area', 'lim', 'cur'].forEach((k) => { if (v[k] != null) f[k].value = v[k]; }); } } catch { /* */ }
  rentApply();
  f.addEventListener('submit', (e) => { e.preventDefault(); rentRender(); });
  f.addEventListener('change', rentRender);
  $('#rent-out').addEventListener('click', (e) => {
    const a = e.target.closest('a[data-d]'); if (a) { e.preventDefault(); select(a.dataset.d); return; }
    const b = e.target.closest('[data-m]');
    if (b) { if (LEVEL !== 'c') setLevel('c'); $('#metric').value = b.dataset.m; updateMetric(); goTo('mapsec'); }
  });
  rentRender();
}
// ---------- investir para arrendar (contas em calc.js: invest)
const INV_KEY = 'imopt.invest.v1';
const INV_DEF = { area: 90, down: 20, years: 30, hold: 10, pg: 0, rg: (RENT_COEF.value - 1) * 100, vac: 1, condo: 30, ins: 150, maint: 5, cy: 1, closing: 1000, sell: 5, marg: 35 };
function invParams(m, v = {}) {
  const area = v.area || INV_DEF.area, num = (k) => (v[k] != null ? v[k] : INV_DEF[k]);
  const price = v.price || (m.price != null ? m.price * area : null), rent = v.rent || (m.rent != null ? m.rent * area : null);
  if (!price || !rent) return null;
  return { price, rent, down: num('down') / 100, rate: v.rate != null ? v.rate : affRateNow(), years: num('years'), hold: num('hold'),
    priceGrowth: num('pg') / 100, rentGrowth: num('rg') / 100, vacancy: num('vac'), condo: num('condo'), ins: num('ins'),
    maint: num('maint') / 100, imiRate: m.imi_rate ?? 0.003, vpt: v.vpt || null, contractYears: num('cy'), closing: num('closing'),
    sellCost: num('sell') / 100, marginal: num('marg') / 100, ra: islands(m.dico), startYear: new Date().getFullYear() };
}
// mapa: rendibilidade líquida de 90 m² medianos, sem crédito (o 1.º ano de invest())
function invNetYield(m) {
  const o = invParams(m, { down: 100 });
  return o ? invest(o).netYield : null;
}
function invRead() {
  const f = $('#inv-form'), num = (k) => { const x = parseFloat(String(f[k].value).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(x) ? x : null; };
  const name = f.conc.value.trim().toLowerCase(), m = MUNIS.find((x) => x.name.toLowerCase() === name);
  const v = { conc: f.conc.value.trim(), dico: m ? m.dico : null };
  ['area', 'price', 'rent', 'down', 'rate', 'years', 'hold', 'pg', 'rg', 'vac', 'condo', 'ins', 'maint', 'vpt', 'cy', 'closing', 'sell', 'marg', 'reserve', 'alt'].forEach((k) => { v[k] = num(k); });
  return v;
}
function invRender() {
  const v = invRead(), out = $('#inv-out');
  try { localStorage.setItem(INV_KEY, JSON.stringify(v)); } catch { /* sem armazenamento */ }
  const m = v.dico ? BY[v.dico] : null;
  if (!m) { out.innerHTML = '<p class="muted">Escolhe um concelho da lista.</p>'; return; }
  const o = invParams(m, v);
  if (!o) { out.innerHTML = `<p class="banner">Sem preço ou renda publicados para ${esc(m.name)}: indica-os nos campos.</p>`; return; }
  const r = invest(o), y1 = r.rows[0], last = r.rows[r.rows.length - 1];
  const tile = (label, val, ctx = '') => `<div class="stat"><span class="muted">${esc(label)}</span><b>${val}</b>${ctx ? `<span class="ctx">${ctx}</span>` : ''}</div>`;
  const ltvMax = BDP.ltv.sec;
  const warn = [];
  if (o.down < 1 - ltvMax - 1e-9) warn.push(`entrada abaixo de ${fmt.n((1 - ltvMax) * 100, 0)}%: fora da habitação própria e permanente, o Banco de Portugal limita o crédito a ${fmt.n(ltvMax * 100, 0)}% do valor`);
  if (o.years > BDP.years.young) warn.push(`prazo acima de ${BDP.years.young} anos (o máximo; ${BDP.years.other} para quem tem mais de 35 anos)`);
  const tiles = [
    tile('Dinheiro à cabeça', fmt.eur(r.cash0), `entrada ${fmt.eur(o.price - r.loan)} + IMT ${fmt.eur(r.tax.imt)} + Imposto do Selo ${fmt.eur(r.tax.isb + r.tax.isl)} + escritura ${fmt.eur(o.closing)}`),
    tile('Prestação', r.loan > 0 ? `${fmt.eur(r.pay)}/mês` : 'sem crédito', r.loan > 0 ? `${fmt.eur(r.loan)} a ${fmt.n(o.rate, 2)}%, ${o.years} anos` : ''),
    tile('Fluxo de caixa no 1.º ano', `${y1.cf >= 0 ? '+' : '−'}${fmt.eur(Math.abs(y1.cf / 12))}/mês`, `${y1.cf >= 0 ? 'a renda paga tudo e sobra' : 'tens de pôr dinheiro todos os meses'} · IRS ${fmt.pct(y1.irsRate, 0)} sobre as rendas`),
    tile('Rendibilidade', `${fmt.pct(r.grossYield, 1)} bruta`, `${fmt.pct(r.netYield, 1)} líquida de custos e IRS (sobre preço + impostos)`),
    tile(`TIR em ${o.hold} anos`, r.irr == null ? '—' : fmt.pct(r.irr, 1), `com a venda: ${fmt.eur(r.sale)} (${fmt.spct(o.priceGrowth, 1)}/ano) − custos ${fmt.eur(r.sellCost)} − crédito em dívida ${fmt.eur(last.balance)} − mais-valias ${fmt.eur(r.cgt)}`),
  ];
  const pgs = [-0.02, 0, 0.02, 0.04], rts = [o.rate, o.rate + 2];
  const sens = `<div class="table-wrap"><table class="ol-table"><thead><tr><th>TIR em ${o.hold} anos</th>${pgs.map((g) => `<th>casa ${fmt.spct(g, 0)}/ano</th>`).join('')}</tr></thead><tbody>${rts.map((rt) => `<tr><td>taxa ${fmt.n(rt, 2)}%</td>${pgs.map((g) => { const x = invest({ ...o, rate: rt, priceGrowth: g }).irr; return `<td>${x == null ? '—' : fmt.pct(x, 1)}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
  const yrs = `<details><summary class="muted">Ano a ano</summary><div class="table-wrap"><table class="ol-table"><thead><tr><th>Ano</th><th>Renda/mês</th><th>Rendas</th><th>IMI, cond., seguro, manut.</th><th>IRS</th><th>Prestações</th><th>Fluxo</th><th>Crédito em dívida</th></tr></thead><tbody>${r.rows.map((x) => `<tr><td>${x.year}</td><td>${fmt.eur(x.rentM)}</td><td>${fmt.eur(x.gross)}</td><td>${fmt.eur(x.imi + x.condo + x.ins + x.maint)}</td><td>${fmt.eur(x.irs)} (${fmt.pct(x.irsRate, 0)})</td><td>${fmt.eur(x.debt)}</td><td>${x.cf >= 0 ? '+' : '−'}${fmt.eur(Math.abs(x.cf))}</td><td>${fmt.eur(x.balance)}</td></tr>`).join('')}</tbody></table></div></details>`;
  const li = [];
  li.push(`Preço e renda de partida: ${v.price ? 'os que indicaste' : `mediana de venda de ${esc(m.name)} (${fmt.eur(m.price)}/m², INE, 12 meses até ${qpt(META.latest_price_period)})`}${v.rent ? '' : ` e renda mediana dos novos contratos (${fmt.eur2(m.rent)}/m², ${m.rent_year ? String(m.rent_year).slice(0, 4) : 'último ano'})`} × ${fmt.n(v.area || INV_DEF.area, 0)} m². São medianas do concelho: a casa concreta pode estar longe delas.`);
  const ctx = [];
  if (m.rent_growth_1y != null) ctx.push(`renda dos novos contratos ${fmt.spct(m.rent_growth_1y, 0)} no último ano`);
  if (m.rent_fc != null && m.rent != null) ctx.push(`previsão da renda para ${m.rent_fc_year}: ${fmt.spct(m.rent_fc / m.rent - 1, 0)}`);
  if (m.fc_growth_12m != null) ctx.push(`previsão do preço a 12 meses: ${fmt.spct(m.fc_growth_12m)}`);
  if (m.price_growth_3y != null) ctx.push(`preço ${fmt.spct(m.price_growth_3y, 0)} em 3 anos`);
  if (m.val_count != null) ctx.push(`${fmt.n(m.val_count, 0)} avaliações bancárias em 3 meses (quanto mais, mais fácil vender)`);
  if (m.imi_rate != null) ctx.push(`IMI de ${imiPct(m.imi_rate)}`);
  if (m.al_beds_per_100 != null) ctx.push(`${fmt.n(m.al_beds_per_100, 1)} camas de alojamento local por 100 casas`);
  if (ctx.length) li.push(`${esc(m.name)}: ${ctx.join('; ')}. A valorização e a subida da renda acima são tuas: a tabela mostra como a TIR muda com elas.`);
  li.push(`IRS sobre as rendas: ${fmt.pct(y1.irsRate, 0)} no 1.º ano — 10% para rendas até 2 300 €/mês até 2029; depois, ou acima disso, 25% (15% com contratos de 5 a 10 anos, 10% com 10 ou mais). Sobre a renda menos IMI, condomínio e manutenção; os juros do crédito não se deduzem. Mais-valia na venda: metade do ganho à tua taxa marginal (${fmt.n(o.marginal * 100, 0)}%), sem os coeficientes de desvalorização da moeda — por isso o imposto está por excesso.`);
  li.push(`IMT e Imposto do Selo de 2.ª habitação ou para arrendar${o.ra ? ' (escalões das regiões autónomas)' : ''}; IMI ${o.vpt ? 'sobre o VPT que indicaste' : 'sobre o preço (por excesso: o VPT costuma ser mais baixo)'}. A subida da renda por omissão é o coeficiente legal de ${RENT_COEF.year} (${fmt.spct(RENT_COEF.value - 1, 2)}): o máximo para um contrato em curso.`);
  li.push('Fora das contas: obras e mobília, seguros de vida do crédito, comissões bancárias, AIMI (património acima de 600 mil € de VPT), inquilinos que não pagam, mudanças de lei. Não é aconselhamento financeiro nem fiscal.');
  out.innerHTML = `${warn.length ? `<p class="banner">⚠ ${warn.join('; ')}.</p>` : ''}<div class="stats">${tiles.join('')}</div>
    <p class="muted" style="margin:14px 0 4px"><b>Sensibilidade</b>: TIR conforme a valorização da casa e a taxa do crédito</p>${sens}${yrs}
    <p class="im-buttons"><button type="button" class="btn" id="inv-payback">⏱ Quando recupero o dinheiro investido?</button></p>
    ${investBooksHtml(o, r, v, m)}
    <ul class="read">${li.map((t) => `<li>${t}</li>`).join('')}</ul>`;
}
// do Investir para a calculadora de recuperação, com os mesmos números
function invToPayback() {
  const v = invRead(), m = v.dico ? BY[v.dico] : null, o = m ? invParams(m, v) : null, R = GD_RUN.payback;
  if (!o || !R) return;
  const g = R.f, put = (k, x) => { if (g.elements[k] && x != null && Number.isFinite(x)) g.elements[k].value = +x.toFixed(2); };
  ['invested', 'loanbal', 'imi', 'works', 'value', 'alt', 'horizon'].forEach((k) => { g.elements[k].value = ''; });
  put('price', o.price); put('down', o.down * 100); put('rent', o.rent); put('rate', o.rate); put('years', o.years);
  put('vac', o.vacancy); put('condo', o.condo); put('ins', o.ins); put('maint', o.maint * 100); put('rg', o.rentGrowth * 100);
  put('pg', o.priceGrowth * 100); put('cy', o.contractYears); put('marg', o.marginal * 100); put('sell', o.sellCost * 100);
  if (o.vpt) put('imi', o.vpt * o.imiRate); else put('imi', o.price * o.imiRate);
  if (v.alt != null) put('alt', v.alt);
  g.elements.conc.value = m.name; ['buyyear', 'received', 'extra'].forEach((k) => { g.elements[k].value = ''; });
  showTab('guia', 'guide'); R.pick(); R.run();
}
function initInvest() {
  const f = $('#inv-form');
  try { const v = JSON.parse(localStorage.getItem(INV_KEY) || 'null'); if (v) Object.entries(v).forEach(([k, x]) => { if (x != null && f[k]) f[k].value = x; }); } catch { /* */ }
  f.addEventListener('submit', (e) => { e.preventDefault(); invRender(); });
  f.addEventListener('change', (e) => { if (f.conc.value.trim()) invRender(); });
  $('#inv-clear').addEventListener('click', () => { f.reset(); try { localStorage.removeItem(INV_KEY); } catch { /* */ } $('#inv-out').innerHTML = ''; });
  $('#inv-out').addEventListener('click', (e) => {
    const a = e.target.closest('a[data-d]'); if (a) { e.preventDefault(); select(a.dataset.d); return; }
    if (e.target.closest('#inv-payback')) invToPayback();
  });
  if (f.conc.value.trim()) invRender();
}
function initImovel() {
  $('#im-disclaimer').innerHTML = IM_DISCLAIMER;
  $('#im-conc').innerHTML = MUNIS.map((m) => `<option value="${esc(m.name)}"></option>`).join('');
  const f = $('#im-form');
  const yNow = new Date().getFullYear();
  f.year.innerHTML = '<option value="">ano</option>' + Array.from({ length: yNow - 2007 }, (_, i) => yNow - i).map((y) => `<option>${y}</option>`).join('');
  f.month.innerHTML = '<option value="">mês</option>' + MESES.map((n, i) => `<option value="${String(i + 1).padStart(2, '0')}">${n}</option>`).join('');
  f.conc.addEventListener('change', () => imParishes(''));
  f.addEventListener('submit', (e) => { e.preventDefault(); imAnalyse().catch((x) => { console.error(x); $('#im-out').innerHTML = '<p class="banner">Não foi possível calcular a análise.</p>'; }); });
  $('#im-clear').addEventListener('click', () => { f.reset(); $('#im-out').innerHTML = ''; try { localStorage.removeItem(IM_KEY); } catch { /* */ } imParishes(''); });
  $('#im-out').addEventListener('click', (e) => {
    if (e.target.id === 'im-print') { document.body.classList.add('print-imovel'); window.print(); setTimeout(() => document.body.classList.remove('print-imovel'), 500); }
  });
  imLoad();
}
// Os gráficos são imagens (canvas) com as cores lidas ao desenhar: com o sistema em modo escuro sairiam com
// texto claro no papel branco. Antes de imprimir, redesenha os gráficos visíveis com as cores do modo claro.
function printColors(on) {
  if (!matchMedia('(prefers-color-scheme: dark)').matches) return;
  document.documentElement.classList.toggle('print-light', on);
  if (TAB === 'imovel' && imLast && $('#im-chart')) try { imChart('im-chart', imLast); } catch (e) { console.error(e); }
  if (TAB === 'mercado' && selected && SER) try { select(selected, false); } catch (e) { console.error(e); }
}
function renderSummary() {
  const t = [], n = NAT && NAT.series && NAT.series.hpi_real;
  if (n && n.length > 4) {
    const a = n[n.length - 1], b = n[n.length - 5];
    t.push(['Preço real (país)', fmt.spct(a[1] / b[1] - 1), `num ano até ${qpt(a[0])}, já sem inflação`, 'national']);
  }
  const A = OL && OL.afford_hist;
  if (A && A.last) t.push(['Esforço de compra', fmt.pct(A.last.effort_wage ?? A.last.effort_irs, 0), `90 m² no país, do ${A.last.effort_wage != null ? 'salário médio' : 'rendimento IRS'} (${qpt(A.last.period)})`, 'outlook']);
  if (OL && OL.credit) t.push(['Crédito novo', `${fmt.n(OL.credit.last12 / 1000, 1)} mil M€`, `12 meses até ${OL.credit.until}${OL.credit.change != null ? `, ${fmt.spct(OL.credit.change, 0)}` : ''}`, 'outlook']);
  if (OL && OL.cycle) { const c = OL.cycle; t.push(['Fim de ciclo?', `${c.counts.up_down} de ${c.n}`, 'concelhos com preço a subir e compras a cair', 'outlook']); }
  if (OL && OL.sales) t.push(['Previsão 12 meses', fmt.spct(OL.sales.median_growth_12m), `concelho típico, até ${qpt(OL.sales.target_period)}`, 'outlook']);
  if (OL && OL.europe) t.push(['Portugal na UE', `${OL.europe.rank}.º de ${OL.europe.n}`, `subida real desde 2015 (${fmt.spct(OL.europe.pt.real_2015, 0)})`, 'outlook']);
  if (!t.length) return;
  $('#summary').hidden = false;
  $('#summary-tiles').innerHTML = t.map(([l, v, c, h]) => `<a class="stat sum-tile" href="#${h}" data-go="${h}"><span class="muted">${esc(l)}</span><b>${esc(v)}</b><span class="ctx">${esc(c)}</span></a>`).join('');
  $('#summary-tiles').onclick = (e) => { const a = e.target.closest('[data-go]'); if (a) { e.preventDefault(); goTo(a.dataset.go); } };
}
function renderSources() {
  const S = META.sources || {}, ine = S.ine || {}, mac = S.macro || {}, at = S.at || {}, tur = S.turismo || {}, osmS = S.osm || {}, apa = S.apa || {}, sum = META.ine_summary;
  const ent = (o) => Object.entries(o).filter(([k]) => k !== 'geo');
  const all = [...ent(ine).map(([k, v]) => ['INE', k, String(v)]), ...ent(mac).map(([k, v]) => ['BCE/Eurostat/BIS', k, String(v)]),
    ...ent(at).map(([k, v]) => ['Finanças (AT)', k, String(v)]),
    ...ent(tur).map(([k, v]) => ['Turismo de Portugal', k, String(v)]), ...ent(osmS).map(([k, v]) => ['OpenStreetMap', k, String(v)]),
    ...ent(apa).map(([k, v]) => ['APA', k, String(v)]),
    ...(ine.geo ? [['Fronteiras', 'concelhos', String(ine.geo)]] : [])].filter((r) => !r[2].startsWith('sem código'));
  if (!all.length) { $('#sources').hidden = true; return; }
  // séries que deixaram de ser atualizadas na fonte (ex.: mudança de código ou de base), sem dar erro
  const stale = (META.stale || []).filter((r) => r && r.key);
  const bad = all.filter((r) => /^(CACHE|ERRO|AVISO)/.test(r[2]));
  // só os que ficaram por contactar; os códigos que o INE recusou contam como séries com dados anteriores
  const cache = bad.filter((r) => r[0] === 'INE' && r[2].startsWith('CACHE') && !r[2].startsWith('CACHE (INE recusou'));
  const day = META.built_at.slice(0, 10);
  let head;
  if (cache.length) head = `⚠ O INE não respondeu neste build (${day}): ${cache.length} ${cache.length === 1 ? 'indicador usa' : 'indicadores usam'} os dados do último build que chegou ao INE${sum && sum.last_live ? ` (${sum.last_live})` : ''}. Nova tentativa automática mais tarde.`;
  else if (bad.length) {
    const old = bad.filter((r) => r[2].startsWith('CACHE')).length, err = bad.length - old;
    head = `Fontes atualizadas em ${day}${old ? `; ${old} ${old === 1 ? 'série usa' : 'séries usam'} os dados do último build que ${old === 1 ? 'a' : 'as'} obteve` : ''}${err ? `; ${err} ${err === 1 ? 'indicador opcional' : 'indicadores opcionais'} com erro (fora do painel)` : ''}.`;
  }
  else head = `✓ Todas as fontes atualizadas em ${day}.`;
  if (stale.length) head += ` ⚠ ${stale.length} ${stale.length === 1 ? 'série parece parada' : 'séries parecem paradas'} na fonte (último dado mais antigo do que o normal).`;
  $('#sources').hidden = false;
  $('#sources').classList.toggle('warn', cache.length > 0 || stale.length > 0);
  $('#sources-sum').innerHTML = `${esc(head)} ${info('sources')}`;
  const ok = all.length - bad.length;
  const staleTxt = stale.length ? `<p class="muted">Séries paradas: ${stale.map((r) => `${esc(r.source)} ${esc(r.key)} (último período ${esc(qpt(r.last))}, há ${r.months} meses; normal até ${r.limit})`).join('; ')}. A fonte pode ter mudado de código ou de base: os números que dependem destas séries podem estar desatualizados.</p>` : '';
  $('#sources-body').innerHTML = `<p class="muted">${ok} de ${all.length} fontes descarregadas neste build.</p>${staleTxt}` + (bad.length
    ? `<div class="table-wrap"><table class="ol-table"><thead><tr><th>Fonte</th><th>Indicador</th><th>Estado</th></tr></thead><tbody>${bad.map((r) =>
      `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td style="text-align:left">${esc(r[2].slice(0, 260))}</td></tr>`).join('')}</tbody></table></div>` : '');
}
// ---------- separadores: cada secção pertence a um tema; os links entre secções mudam de separador sozinhos
// ---------- guia: perguntas -> concelhos e freguesias que melhor encaixam
const GUIDE_KEY = 'imopt.guide.v1';
const G_STEPS = 5;
const G_AREA = { t01: 50, t2: 80, t3: 110, t4: 150 };
const G_TYPN = { t01: 'T0/T1', t2: 'T2', t3: 'T3', t4: 'T4+' };
const G_ZONES = [['01', 'Aveiro'], ['02', 'Beja'], ['03', 'Braga'], ['04', 'Bragança'], ['05', 'Castelo Branco'], ['06', 'Coimbra'], ['07', 'Évora'],
  ['08', 'Faro'], ['09', 'Guarda'], ['10', 'Leiria'], ['11', 'Lisboa'], ['12', 'Portalegre'], ['13', 'Porto'], ['14', 'Santarém'], ['15', 'Setúbal'],
  ['16', 'Viana do Castelo'], ['17', 'Vila Real'], ['18', 'Viseu'], ['3', 'Madeira'], ['4', 'Açores']];
const G_W = [['0', 'Não interessa'], ['1', 'Importa'], ['2', 'Importa muito']];
// critérios: valor por concelho (m) e, quando existe, por freguesia (p); dir 1 = mais é melhor
const G_CRIT = [
  { key: 'fit', label: 'Folga no orçamento', goals: 'buy rent invest', def: { buy: 1, rent: 2, invest: 1 }, dir: 1, f: (v) => `sobram ${fmt.pct(v, 0)}` },
  { key: 'yield', label: 'Rendibilidade líquida (renda − custos e IRS)', goals: 'invest', def: { invest: 2 }, dir: 1, f: (v) => `${fmt.pct(v, 1)} líquida` },
  { key: 'growth', label: 'Valorização prevista a 12 meses', goals: 'buy invest', def: { buy: 1, invest: 1 }, dir: 1, f: (v) => `previsão ${fmt.spct(v, 1)}` },
  { key: 'risk', label: 'Menos risco de correção dos preços (score do painel)', goals: 'buy invest', def: { buy: 2, invest: 1 }, dir: -1, f: (v) => `risco de correção ${fmt.n(v, 0)}/100` },
  { key: 'demand', label: 'Procura de arrendamento (contratos novos por casa)', goals: 'invest', def: { invest: 1 }, dir: 1, f: (v) => `${fmt.n(v, 1)} contratos/1000 casas` },
  { key: 'rstable', label: 'Rendas a subir menos', goals: 'rent', def: { rent: 1 }, dir: -1, f: (v) => `renda ${fmt.spct(v, 0)} num ano` },
  { key: 'rsupply', label: 'Mais escolha (contratos novos por casa)', goals: 'rent', def: { rent: 1 }, dir: 1, f: (v) => `${fmt.n(v, 1)} contratos/1000 casas` },
  { key: 'liquid', label: 'Mercado com movimento (avaliações bancárias por casa)', goals: 'buy invest', def: {}, dir: 1, f: (v) => `${fmt.n(v, 1)} avaliações/1000 casas` },
  { key: 'services', label: 'Escolas e saúde (OpenStreetMap)', goals: 'buy rent invest', def: { buy: 1, rent: 1 }, dir: 1, f: (v) => `${fmt.n(v, 1)} escolas e unid. de saúde/1000 casas`, need: () => PAR && PAR.rows.some((r) => r.n_school != null) },
  { key: 'flood', label: 'Menos área em zona inundável (APA)', goals: 'buy rent invest', def: {}, dir: -1, f: (v) => `${fmt.n(v, 1)}% em zona inundável`, need: () => PAR && PAR.rows.some((r) => r.flood_pct != null) },
  { key: 'repair', label: 'Edifícios em melhor estado (Censos 2021)', goals: 'buy rent invest', def: {}, dir: -1, f: (v) => `${fmt.pct(v, 0)} dos edifícios a precisar de obras`, need: () => PAR && PAR.rows.some((r) => r.bld_repair_share != null) },
  { key: 'lowal', label: 'Pouco alojamento local', goals: 'buy rent invest', def: {}, dir: -1, f: (v) => `${fmt.n(v, 1)} camas de AL/100 casas` },
  { key: 'income', label: 'Vizinhança com rendimentos mais altos (IRS)', goals: 'buy rent invest', def: {}, dir: 1, f: (v) => `IRS mediano ${fmt.eur(v)}/ano` },
  { key: 'young', label: 'População mais jovem', goals: 'buy rent invest', def: {}, dir: -1, f: (v) => `${fmt.n(v, 0)} idosos por 100 jovens` },
  { key: 'metro', label: 'Perto de Lisboa ou do Porto', goals: 'buy rent invest', def: {}, dir: -1, f: (v) => (v < 1 ? 'na área metropolitana' : `a ${fmt.n(v, 0)} km de Lisboa/Porto`) },
];
let G = null, GSTEP = 1, GCENT = null;
const gDefaults = () => ({ goal: 'buy', typ: 't2', area: null, savings: null, income: null, effort: null, maxrent: null, maxprice: null, young: false, nocredit: false,
  zone: 'all', near: '', km: null, coast: 'any', dists: [], small: false, w: {} });
function gLoad() { try { G = { ...gDefaults(), ...(JSON.parse(localStorage.getItem(GUIDE_KEY) || 'null') || {}) }; } catch { G = gDefaults(); } }
function gSave() { try { localStorage.setItem(GUIDE_KEY, JSON.stringify(G)); } catch { /* sem armazenamento */ } }
const gArea = () => G.area || G_AREA[G.typ] || 80;
const gW = (c) => { const w = (G.w[G.goal] || {})[c.key]; return w != null ? +w : (c.def[G.goal] || 0); };
const gCrit = () => G_CRIT.filter((c) => c.goals.split(' ').includes(G.goal) && (!c.need || c.need()));
// preço/m² da tipologia no concelho (INE, 12 meses); sem ela, a mediana de todas as casas
const gPpm = (m) => m[`price_${G.typ}`] ?? m.price;
function gBudget(ra = false) {
  if (G.goal === 'rent') {
    const v = G.maxrent || (G.income ? 0.35 * G.income : null);
    return v ? { value: v, txt: `renda até ${fmt.eur(v)}/mês${G.maxrent ? '' : ' (35% do rendimento líquido)'}` } : null;
  }
  if (G.maxprice) return { value: G.maxprice, txt: `casa até ${fmt.eur(G.maxprice)} (o valor que indicaste)` };
  if (!G.savings) return null;
  const use = G.goal === 'buy' ? 'hpp' : 'sec', rate = affRateNow(), years = G.goal === 'buy' && G.young ? 40 : 30;
  const r = maxPrice({ savings: G.savings, income: G.income || 0, effort: (G.effort || 35) / 100, rate, years, use, young: G.goal === 'buy' && G.young, ra, closing: 1000, credit: !(G.goal === 'invest' && G.nocredit) });
  const lim = r.loan <= 0 ? 'só com a poupança' : r.limit === 'income' ? `o crédito fica limitado pelo rendimento (prestação de ${fmt.eur(r.pay)}/mês)` : `a poupança chega para a entrada de ${fmt.n((1 - BDP.ltv[use]) * 100, 0)}% mais impostos (prestação de ${fmt.eur(r.pay)}/mês)`;
  return { value: r.price, r, txt: `casa até ${fmt.eur(r.price)}: ${fmt.eur(r.loan)} de crédito a ${fmt.n(rate, 2)}% em ${years} anos e ${fmt.eur(r.price - r.loan)} de entrada, mais ${fmt.eur(r.taxes)} de IMT e Imposto do Selo e ~${fmt.eur(1000)} de escritura; ${lim}` };
}
function gCentroids() {
  if (GCENT || !GEO) return GCENT;
  GCENT = {};
  GEO.features.forEach((f) => {
    const g = f.geometry; if (!g) return;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    let best = null; polys.forEach((p) => { if (!best || p[0].length > best.length) best = p[0]; });
    if (!best) return;
    const n = best.length; GCENT[f.properties.dico] = [best.reduce((a, c) => a + c[0], 0) / n, best.reduce((a, c) => a + c[1], 0) / n];
  });
  return GCENT;
}
function gKm(a, b) {
  const R = 6371, rad = Math.PI / 180, dLat = (b[1] - a[1]) * rad, dLon = (b[0] - a[0]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
// agregados das freguesias por concelho: escolas+saúde por 1000 casas e % de área inundável (média pesada pelas casas)
function gParAgg() {
  const out = {};
  if (!PAR) return out;
  const hasFl = PAR.rows.some((r) => r.flood_pct != null);
  PAR.rows.forEach((r) => {
    const o = out[r.dico] || (out[r.dico] = { sv: 0, svn: 0, fl: 0, fln: 0, rp: 0, rpn: 0 }), n = r.census_total || 0;
    if (r.bld_repair_share != null && r.bld_n) { o.rp += r.bld_repair_share * r.bld_n; o.rpn += r.bld_n; }
    if (r.n_school != null && n) { o.sv += r.n_school + (r.n_health || 0); o.svn += n; }
    if (hasFl && n && !islands(r.dico)) { o.fl += (r.flood_pct || 0) * n; o.fln += n; }
  });
  return out;
}
// mercado de arrendamento pequeno: menos de 100 contratos novos num ano, ou o INE nem publica (poucos casos)
const G_SMALL = 100;
const gSmall = (m) => m.rent_contracts == null || m.rent_contracts < G_SMALL;
function gZoneOk(m) {
  if (G.goal === 'invest' && !G.small && gSmall(m)) return false;
  if (G.coast === 'coast' && !m.coastal) return false;
  if (G.coast === 'inland' && m.coastal) return false;
  if (G.zone === 'dist') return !G.dists.length || G.dists.some((d) => m.dico.startsWith(d));
  if (G.zone === 'near') {
    const ref = MUNIS.find((x) => x.name.toLowerCase() === String(G.near).trim().toLowerCase()), C = gCentroids();
    if (!ref || !C || !C[ref.dico] || !C[m.dico]) return true;
    return gKm(C[ref.dico], C[m.dico]) <= (G.km || 30);
  }
  return true;
}
function gVals(m, cost, agg) {
  const per1000 = (x) => (x != null && m.census_total ? (x / m.census_total) * 1000 : null), a = agg[m.dico];
  const v = { fit: null, growth: m.fc_growth_12m, risk: m.score_overall, demand: per1000(m.rent_contracts), rsupply: per1000(m.rent_contracts),
    rstable: m.rent_growth_1y, liquid: per1000(m.val_count), lowal: m.al_beds_per_100, income: m.irs_median, young: m.ageing_index, metro: m.dist_metro_km,
    services: a && a.svn ? (a.sv / a.svn) * 1000 : null, flood: a && a.fln ? a.fl / a.fln : null, repair: a && a.rpn ? a.rp / a.rpn : null };
  if (G.goal === 'invest' && m.rent != null && cost) { const o = invParams(m, { area: gArea(), price: cost, down: 100 }); v.yield = o ? invest(o).netYield : null; }
  return v;
}
function gParishes(m, budget, crit) {
  if (!PAR) return null;
  const area = gArea(), adj = m.price && gPpm(m) ? gPpm(m) / m.price : 1, hasFl = PAR.rows.some((r) => r.flood_pct != null);
  const rows = PAR.rows.filter((r) => r.dico === m.dico).map((r) => {
    const cost = G.goal === 'rent' ? (r.rent != null ? r.rent * area : null) : (r.price != null ? r.price * adj * area : null);
    if (cost == null) return null;
    const rentM = (r.rent ?? m.rent) * area;
    return { id: r.code, r, cost, vals: { fit: budget / cost - 1, yield: G.goal === 'invest' && rentM ? (rentM * 12) / cost : null,
      services: r.n_school != null && r.census_total ? ((r.n_school + (r.n_health || 0)) / r.census_total) * 1000 : null,
      flood: hasFl ? (r.flood_pct ?? 0) : null, lowal: r.al_per_100, income: r.irs_median, rstable: r.rent_g1y, repair: r.bld_repair_share } };
  }).filter(Boolean);
  if (!rows.length) return { none: true };
  const fits = rows.filter((x) => x.vals.fit >= -0.05);
  if (!fits.length) return { over: rows.length };
  const pc = crit.filter((c) => ['fit', 'yield', 'services', 'flood', 'lowal', 'income', 'rstable', 'repair'].includes(c.key));
  return { list: rankBy(fits, pc).slice(0, 3) };
}
function gTag(c, v, p) { return `<span class="g-tag ${p >= 0.75 ? 'up' : 'down'}" title="${esc(c.label)}: ${p >= 0.75 ? 'entre os melhores' : 'entre os piores'}">${p >= 0.75 ? '✓' : '✗'} ${esc(c.f(v))}</span>`; }
async function gResults() {
  const out = $('#guide-out');
  out.innerHTML = '<p class="muted">A calcular…</p>';
  await ensurePar().catch(() => null);
  const crit = gCrit().map((c) => ({ ...c, w: gW(c) })), area = gArea();
  const bMain = gBudget(false), bIsl = G.goal === 'rent' ? bMain : gBudget(true);
  if (!bMain) { out.innerHTML = `<p class="banner">Falta o orçamento: ${G.goal === 'rent' ? 'indica o rendimento ou a renda máxima' : 'indica a poupança (e o rendimento, se vais pedir crédito) ou o preço máximo'} no passo 3.</p>`; return; }
  const agg = gParAgg();
  const all = MUNIS.filter(gZoneOk).map((m) => {
    const cost = G.goal === 'rent' ? (m.rent != null ? m.rent * area : null) : (gPpm(m) != null ? gPpm(m) * area : null);
    if (cost == null) return null;
    const budget = (islands(m.dico) ? bIsl : bMain).value, vals = gVals(m, cost, agg);
    vals.fit = budget / cost - 1;
    return { id: m.dico, m, cost, budget, vals };
  }).filter(Boolean);
  const fits = all.filter((x) => x.vals.fit >= -0.05);
  const what = `${G_TYPN[G.typ]} de ${fmt.n(area, 0)} m²`;
  let html = `<div class="verdict"><b>Orçamento:</b> ${esc(bMain.txt)}.</div>`;
  if (!all.length) { out.innerHTML = html + '<p class="banner">Nenhum concelho nessa zona tem preço ou renda publicados. Alarga a zona no passo 4.</p>'; return; }
  if (!fits.length) {
    const near = all.sort((a, b) => b.vals.fit - a.vals.fit).slice(0, 5);
    out.innerHTML = html + `<p class="banner">Com este orçamento, nenhum concelho da zona escolhida tem um ${esc(what)} mediano ao alcance. Os mais próximos:</p><ul class="g-par">${near.map((x) => `<li><a class="lnk" href="#c-${x.m.dico}">${esc(x.m.name)}</a>: ${G.goal === 'rent' ? `${fmt.eur(x.cost)}/mês` : fmt.eur(x.cost)} (${fmt.pct(-x.vals.fit, 0)} acima)</li>`).join('')}</ul><p class="muted">Experimenta uma casa mais pequena (passo 2), outra zona (passo 4) ou, a comprar, mais poupança ou outro prazo.</p>`;
    return;
  }
  const ranked = rankBy(fits, crit).slice(0, 10);
  html += `<p class="muted">${fmt.n(fits.length, 0)} de ${fmt.n(all.length, 0)} concelhos na zona escolhida têm um ${esc(what)} mediano dentro do orçamento. Os 10 que melhor encaixam no que escolheste:</p><ol class="g-res">`;
  ranked.forEach((x, i) => {
    const m = x.m, used = crit.filter((c) => c.w > 0 && x.parts[c.key] != null);
    const up = used.filter((c) => x.parts[c.key] >= 0.75).sort((a, b) => x.parts[b.key] - x.parts[a.key]).slice(0, 4);
    const down = used.filter((c) => x.parts[c.key] <= 0.25).sort((a, b) => x.parts[a.key] - x.parts[b.key]).slice(0, 3);
    const warn = [];
    if (x.vals.fit < 0) warn.push(`ligeiramente acima do orçamento (${fmt.pct(-x.vals.fit, 0)})`);
    if (m.band === 'red') warn.push('risco de correção elevado no painel');
    if (m.volatile) warn.push('preço mediano instável (poucas vendas)');
    if (gSmall(m)) warn.push(m.rent_contracts == null ? 'mercado pequeno: o INE não publica os contratos de arrendamento (poucos casos)' : `mercado pequeno: ${fmt.n(m.rent_contracts, 0)} contratos de arrendamento num ano`);
    const miss = crit.filter((c) => c.w > 0 && x.missing.includes(c.key)).map((c) => c.label.toLowerCase());
    if (miss.length) warn.push(`sem dados: ${miss.join(', ')}`);
    const P = gParishes(m, x.budget, crit);
    const ptxt = !P ? '' : P.none ? `<p class="muted">O INE não publica ${G.goal === 'rent' ? 'rendas' : 'preços'} por freguesia neste concelho (poucas ${G.goal === 'rent' ? 'rendas' : 'vendas'}).</p>`
      : P.over ? `<p class="muted">Nas ${P.over} freguesias com ${G.goal === 'rent' ? 'renda' : 'preço'} publicado, a mediana fica acima do orçamento: procura nas restantes, ou casas abaixo da mediana.</p>`
        : `<ul class="g-par">${P.list.map((q) => `<li><b>${esc(q.r.name)}</b>: ${G.goal === 'rent' ? `${fmt.eur(q.cost)}/mês` : `~${fmt.eur(q.cost)}`}${q.vals.fit >= 0 ? `, sobram ${fmt.pct(q.vals.fit, 0)}` : ' (à justa)'}${q.vals.yield != null ? ` · ${fmt.pct(q.vals.yield, 1)} bruta` : ''}${q.vals.services != null ? ` · ${fmt.n(q.vals.services, 1)} escolas e saúde/1000 casas` : ''}${q.r.flood_pct != null ? ` · ${fmt.n(q.r.flood_pct, 1)}% em zona inundável` : ''}${q.r.volatile ? ' · <span class="muted">⚠ mediana volátil</span>' : ''}</li>`).join('')}</ul>`;
    html += `<li><div class="g-head"><h3>${i + 1}. <a class="lnk" href="#c-${m.dico}">${esc(m.name)}</a></h3><span class="g-fit">encaixe ${fmt.n(x.score * 100, 0)}/100</span></div>
      <div class="g-bar"><i style="width:${(x.score * 100).toFixed(0)}%"></i></div>
      <div class="muted">${esc(what)}: ${G.goal === 'rent' ? `${fmt.eur(x.cost)}/mês (${fmt.eur2(m.rent)}/m², novos contratos)` : `~${fmt.eur(x.cost)} (${fmt.eur(gPpm(m))}/m², ${m[`price_${G.typ}`] == null ? `mediana de todas as casas — o INE não publica a de ${G_TYPN[G.typ]} aqui` : `mediana de ${G_TYPN[G.typ]}`}, vendas dos últimos 12 meses)`}${G.goal === 'invest' && x.vals.yield != null ? ` · renda ~${fmt.eur(m.rent * area)}/mês · ${fmt.pct(x.vals.yield, 1)} líquida` : ''}</div>
      <div class="g-tags">${up.map((c) => gTag(c, x.vals[c.key], x.parts[c.key])).join('')}${down.map((c) => gTag(c, x.vals[c.key], x.parts[c.key])).join('')}${warn.map((t) => `<span class="g-tag warn">⚠ ${esc(t)}</span>`).join('')}</div>
      ${ptxt}
      <div class="g-nav"><a class="btn" href="#c-${m.dico}">Ver o concelho</a>${G.goal === 'invest' ? ` <button type="button" class="btn" data-inv="${m.dico}" data-price="${Math.round(x.cost)}">Fazer as contas no Investir</button>` : ''}${G.goal === 'rent' ? ' <a class="btn" href="#arrendar">Arrendar</a>' : ''}</div></li>`;
  });
  html += `</ol>${G.goal === 'invest' && !G.small ? `<p class="muted">Ficaram de fora os concelhos com menos de ${G_SMALL} contratos de arrendamento novos num ano (ou sem esse número publicado): a rendibilidade no papel pode ser alta, mas é mais difícil arrendar e vender, e as medianas assentam em poucos casos. Podes incluí-los no passo 4.</p>` : ''}<p class="muted">Como se ordena: em cada critério, cada concelho que cabe no orçamento é comparado com os outros (0 = o pior, 100 = o melhor); o encaixe é a média, com "importa muito" a contar a dobrar. ✓ = entre os 25% melhores nesse critério, ✗ = entre os 25% piores. Os custos são medianas do concelho ou da freguesia × a área: uma casa concreta pode estar muito longe delas. Não é aconselhamento de investimento: é um ponto de partida para procurar, com dados públicos (INE, BCE, Finanças, Turismo de Portugal, APA e OpenStreetMap).</p>`;
  out.innerHTML = html + gdShareHtml('where');
  out.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function gRead() {
  const f = $('#guide-form'), num = (k) => { const x = parseFloat(String(f[k].value).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(x) && x > 0 ? x : null; };
  G.goal = f.goal.value; G.typ = f.typ.value;
  ['area', 'savings', 'income', 'effort', 'maxrent', 'maxprice', 'km'].forEach((k) => { G[k] = num(k); });
  G.young = f.young.checked; G.nocredit = f.nocredit.checked; G.small = f.small.checked; G.zone = f.zone.value; G.near = f.near.value; G.coast = f.coast.value;
  G.dists = [...f.querySelectorAll('input[name=dist]:checked')].map((x) => x.value);
  f.querySelectorAll('select[data-w]').forEach((s) => { (G.w[G.goal] || (G.w[G.goal] = {}))[s.dataset.w] = +s.value; });
  gSave();
}
function gFill() {
  const f = $('#guide-form');
  f.goal.value = G.goal; f.typ.value = G.typ;
  ['area', 'savings', 'income', 'effort', 'maxrent', 'maxprice', 'km'].forEach((k) => { f[k].value = G[k] ?? ''; });
  f.young.checked = !!G.young; f.nocredit.checked = !!G.nocredit; f.small.checked = !!G.small; f.zone.value = G.zone; f.near.value = G.near || ''; f.coast.value = G.coast;
  $('#g-dists').innerHTML = G_ZONES.map(([c, n]) => `<label class="chip"><input type="checkbox" name="dist" value="${c}"${G.dists.includes(c) ? ' checked' : ''}> ${esc(n)}</label>`).join('');
}
function gStep(n) {
  const f = $('#guide-form');
  gRead();
  GSTEP = Math.max(1, Math.min(G_STEPS, n));
  f.querySelectorAll('fieldset[data-step]').forEach((fs) => { fs.hidden = +fs.dataset.step !== GSTEP; });
  f.querySelectorAll('[data-g]').forEach((el) => { el.hidden = !el.dataset.g.split(' ').includes(G.goal); });
  f.querySelectorAll('[data-z]').forEach((el) => { el.hidden = el.dataset.z !== G.zone; });
  f.area.placeholder = String(G_AREA[G.typ] || 80);
  if (GSTEP === 3) { const b = gBudget(false); $('#g-budget').hidden = !b; if (b) $('#g-budget').textContent = `Com estes valores: ${b.txt}.`; }
  if (GSTEP === 5) ensurePar().catch(() => null).then(() => {
    if (GSTEP !== 5) return;
    $('#g-crit').innerHTML = gCrit().map((c) => `<label class="g-row"><span>${esc(c.label)}</span><select data-w="${c.key}">${G_W.map(([v, t]) => `<option value="${v}"${+v === gW(c) ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`).join('');
  });
  $('#g-progress').textContent = `Passo ${GSTEP} de ${G_STEPS}`;
  $('#g-prev').hidden = GSTEP === 1; $('#g-next').hidden = GSTEP === G_STEPS; $('#g-go').hidden = GSTEP < 3;
}
function initGuide() {
  gLoad();
  gFill(); gStep(1);
  const f = $('#guide-form');
  $('#g-next').addEventListener('click', () => gStep(GSTEP + 1));
  $('#g-prev').addEventListener('click', () => gStep(GSTEP - 1));
  $('#g-reset').addEventListener('click', () => { G = gDefaults(); gSave(); gFill(); gStep(1); $('#guide-out').innerHTML = ''; });
  f.addEventListener('change', (e) => { if (e.target.name === 'typ') f.area.value = ''; gStep(GSTEP); });
  f.addEventListener('input', () => { if (GSTEP === 3) gStep(3); });
  f.addEventListener('submit', (e) => { e.preventDefault(); gRead(); if (GSTEP < 5) gStep(5); gResults(); });
  $('#guide-out').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-inv]');
    if (!b) return;
    const m = BY[b.dataset.inv], inv = $('#inv-form');
    inv.conc.value = m.name; inv.area.value = gArea(); inv.price.value = b.dataset.price; inv.rent.value = '';
    showTab('investir', 'invest'); invRender();
  });
}

// ---------- guias de decisão: taxa do crédito, senhorio, inquilino, vender ou manter
const GD_KEY = 'imopt.guides.v1';
const gdNum = (f, k) => { const el = f[k]; if (!el) return null; const x = parseFloat(String(el.value).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(x) ? x : null; };
const gdMuni = (f) => (f.conc ? MUNIS.find((x) => x.name.toLowerCase() === f.conc.value.trim().toLowerCase()) || null : null);
const gdTile = (label, val, ctx = '') => `<div class="stat"><span class="muted">${esc(label)}</span><b>${val}</b>${ctx ? `<span class="ctx">${ctx}</span>` : ''}</div>`;
async function gdParishes(f) {
  const m = gdMuni(f), keep = f.par.dataset.dico === (m && m.dico) ? f.par.value : '';
  f.par.dataset.dico = m ? m.dico : '';
  f.par.innerHTML = '<option value="">— (usar o concelho)</option>';
  if (!m) return;
  await ensurePar();
  const rows = PAR ? PAR.rows.filter((r) => r.dico === m.dico).sort((a, b) => String(a.name).localeCompare(String(b.name), 'pt')) : [];
  f.par.innerHTML += rows.map((r) => `<option value="${esc(r.code)}">${esc(r.name)}${r.rent == null ? ' (sem renda publicada)' : ''}</option>`).join('');
  if (keep) f.par.value = keep;
}
// renda mediana de novos contratos para a área: freguesia se houver, senão concelho
function gdRent(m, pr, area) {
  if (pr && pr.rent != null) return { v: pr.rent * area, ppm: pr.rent, where: `freguesia ${pr.name}`, year: pr.rent_year };
  if (m && m.rent != null) return { v: m.rent * area, ppm: m.rent, where: m.name, year: m.rent_year ? String(m.rent_year).slice(0, 4) : null };
  return null;
}
// posição de uma renda (€/m²) entre os quartis do concelho: texto
function gdRentPos(ppm, m) {
  if (m.rent_q1 == null || m.rent_q3 == null || m.rent == null) return null;
  if (ppm < m.rent_q1) return { k: 'low', txt: 'abaixo de 3 em cada 4 contratos novos (abaixo do 1.º quartil)' };
  if (ppm <= m.rent) return { k: 'mid', txt: 'na metade mais barata dos contratos novos (entre o 1.º quartil e a mediana)' };
  if (ppm <= m.rent_q3) return { k: 'mid', txt: 'na metade mais cara dos contratos novos (entre a mediana e o 3.º quartil)' };
  return { k: 'high', txt: 'acima de 3 em cada 4 contratos novos (acima do 3.º quartil)' };
}

// 1) taxa fixa, mista ou variável
function glRender() {
  const f = $('#gl-form'), out = $('#gl-out');
  const loan = gdNum(f, 'loan'), years = gdNum(f, 'years') || 30, inc = gdNum(f, 'income'), extra = gdNum(f, 'extra');
  if (!loan) { out.innerHTML = '<p class="muted">Indica o montante do crédito.</p>'; return; }
  const M = OL && OL.rate_mix && OL.rate_mix.rates ? OL.rate_mix.rates : {};
  const own = { f: gdNum(f, 'rf'), i: gdNum(f, 'ri'), o: gdNum(f, 'ro'), p: gdNum(f, 'rp') };
  const rates = {};
  ['f', 'i', 'o', 'p'].forEach((k) => { const v = own[k] ?? (M[k] ? M[k].value : null); if (v != null) rates[k] = v; });
  if (rates.f == null) rates.f = affRateNow();
  const fixShort = Math.min(5, Math.max(1, gdNum(f, 'fs') || 5)), fixLong = Math.min(10, Math.max(6, gdNum(f, 'fl') || 10));
  const plans = loanPlans({ loan, years, rates, fixShort, fixLong });
  const per = Object.values(M)[0] ? Object.values(M)[0].period : null;
  const name = (p) => (p.key === 'f' ? 'Variável' : p.key === 'p' ? 'Fixa todo o prazo' : `Mista, ${fmt.n(p.fixYears, 0)} anos fixos`);
  const src = (p) => (own[p.key] != null ? 'a tua' : M[p.key] ? `média BCE ${esc(M[p.key].period)}` : 'estimativa do painel');
  const cheapest = plans.reduce((a, b) => (b.sc[0].first < a.sc[0].first ? b : a));
  const safest = plans.reduce((a, b) => (b.sc[2].max < a.sc[2].max ? b : a));
  const rows = plans.map((p) => {
    const up = p.sc[2].max - p.sc[0].first;
    return `<tr><td><b>${name(p)}</b><br><span class="muted">${fmt.n(p.rate, 2)}% (${src(p)})</span></td><td>${fmt.eur(p.sc[0].first)}</td>
      <td>${fmt.eur(p.sc[2].max)}${up > 1 ? ` <span class="muted">(+${fmt.eur(up)})</span>` : ''}</td>
      <td>${fmt.eur(p.sc[-1].total)}</td><td>${fmt.eur(p.sc[0].total)}</td><td>${fmt.eur(p.sc[2].total)}</td>
      <td>${p.key === 'f' ? '—' : p.breakeven == null ? 'não compensa em nenhum cenário' : p.breakeven <= 0 ? `já sai mais barata${p.breakeven > -3.9 ? `, a não ser que a Euribor desça mais de ${fmt.n(-p.breakeven, 1)} p.p.` : ''}` : `se a Euribor subir, em média, mais de ${fmt.n(p.breakeven, 1)} p.p.`}</td></tr>`;
  }).join('');
  const li = [];
  li.push(`Hoje, a prestação mais baixa é a da <b>${name(cheapest)}</b> (${fmt.eur(cheapest.sc[0].first)}/mês). Se a Euribor subir 2 p.p., a que menos sobe é a <b>${name(safest)}</b> (no máximo ${fmt.eur(safest.sc[2].max)}/mês).`);
  const v = plans.find((p) => p.key === 'f');
  if (v && extra != null) {
    const up = v.sc[2].max - v.sc[0].first;
    li.push(up <= extra ? `Com a variável, uma subida de 2 p.p. da Euribor aumentaria a prestação em ${fmt.eur(up)}/mês — dentro dos ${fmt.eur(extra)} que dizes aguentar.`
      : `Com a variável, uma subida de 2 p.p. da Euribor aumentaria a prestação em ${fmt.eur(up)}/mês — mais do que os ${fmt.eur(extra)} que dizes aguentar: uma taxa fixa ou mista protege-te disso${plans.some((p) => p.key !== 'f' && p.sc[2].max - p.sc[0].first <= extra) ? ` (${plans.filter((p) => p.key !== 'f' && p.sc[2].max - p.sc[0].first <= extra).map(name).join(', ')} ficam dentro do limite)` : ''}.`);
  }
  if (inc) li.push(`Esforço com a prestação de hoje: ${plans.map((p) => `${name(p)} ${fmt.pct(p.sc[0].first / inc, 0)}`).join(', ')}. O Banco de Portugal só aprova se a prestação com a taxa +${fmt.n(BDP.shock, 1)} p.p. não passar de ${fmt.pct(BDP.dsti, 0)} do rendimento (${v ? (annuity(loan, v.rate + BDP.shock, years) / inc <= BDP.dsti ? 'cumpre' : 'não cumpre') : '—'} na variável).`);
  if (OL && OL.rate_mix && OL.rate_mix.share_variable) li.push(`Em ${esc(OL.rate_mix.share_variable.period)}, ${fmt.pct(OL.rate_mix.share_variable.value, 0)} dos créditos novos foram a taxa variável (ou fixa até 1 ano); os restantes, mistos ou fixos.`);
  if (OL && OL.rates && OL.rates.euribor_now != null) li.push(`Euribor a 12 meses em ${esc(OL.rates.euribor_month)}: ${fmt.n(OL.rates.euribor_now, 2)}%. Ninguém sabe para onde vai: a coluna "compensa se…" diz quanto teria de subir, em média durante todo o crédito, para cada opção sair mais barata do que a variável.`);
  out.innerHTML = `<div class="table-wrap"><table class="ol-table g-table"><thead><tr><th>Tipo de taxa</th><th>Prestação hoje</th><th>Prestação máx. (Euribor +2 p.p.)</th><th>Total pago, Euribor −1 p.p.</th><th>Total pago, Euribor igual</th><th>Total pago, Euribor +2 p.p.</th><th>Face à variável, compensa…</th></tr></thead><tbody>${rows}</tbody></table></div>
    <ul class="im-list">${li.map((x) => `<li>${x}</li>`).join('')}</ul>
    <p class="muted">Como se calcula: ${fmt.eur(loan)} a ${years} anos; a variável muda com a Euribor a partir da 1.ª revisão (ao fim de 1 ano); as mistas pagam a taxa fixa durante os anos fixos e depois a taxa variável de hoje mais a variação da Euribor; a fixa não muda. Variação constante da Euribor durante o crédito (simplificação). As taxas por omissão são médias de todos os créditos novos${per ? ` em ${esc(per)}` : ''} (BCE): a tua depende do spread, da entrada, do rendimento e dos produtos associados. Compara as propostas pela TAEG na Ficha de Informação Normalizada (FINE) de cada banco.</p>`;
}

// 2) senhorio
function gsRender() {
  const f = $('#gs-form'), out = $('#gs-out'), m = gdMuni(f);
  if (!m) { out.innerHTML = '<p class="muted">Escolhe um concelho da lista.</p>'; return; }
  const pr = f.par.value && PARBY[f.par.value] ? PARBY[f.par.value] : null, area = gdNum(f, 'area') || 80;
  const med = gdRent(m, pr, area), rent = gdNum(f, 'rent') || (med ? med.v : null);
  if (!rent) { out.innerHTML = `<p class="banner">Sem renda publicada para ${esc(m.name)}: indica a renda.</p>`; return; }
  const rate = m.imi_rate ?? 0.003, vpt = gdNum(f, 'vpt'), value = gdNum(f, 'value');
  const imi = (vpt || value || (m.price ? m.price * area : 0)) * rate;
  const marg = gdNum(f, 'marg'), year0 = new Date().getFullYear();
  const L = landlord({ rent, vacancy: gdNum(f, 'vac') ?? 1, imi, condo: gdNum(f, 'condo') ?? 30, ins: gdNum(f, 'ins') ?? 150, maint: (gdNum(f, 'maint') ?? 5) / 100,
    growth: RENT_COEF.value - 1, years: 10, startYear: year0, marginal: marg != null ? marg / 100 : null });
  const short = L[0], best = L.reduce((a, b) => (b.net > a.net ? b : a));
  const rateTxt = (l) => [...new Set(l.rows.map((x) => x.rate))].map((r) => { const ys = l.rows.filter((x) => x.rate === r).map((x) => x.year); return `${fmt.pct(r, 0)} (${ys[0]}${ys.length > 1 ? `–${ys[ys.length - 1]}` : ''})`; }).join(', ');
  const rows = L.map((l) => `<tr${l === best ? ' class="g-best"' : ''}><td>${esc(l.label)}</td><td>${rateTxt(l)}</td><td>${fmt.eur(l.first.net / 12)}/mês</td><td>${fmt.eur(l.net)}</td><td>${l === short ? '—' : `+${fmt.eur(l.net - short.net)}`}</td></tr>`).join('');
  const li = [];
  if (rent <= IRS_RENT.moderateMax) li.push(`Com renda até ${fmt.eur(IRS_RENT.moderateMax)}/mês, o IRS é de ${fmt.pct(IRS_RENT.moderate, 0)} até ${IRS_RENT.moderateUntil}, seja qual for a duração (Decreto-Lei 97/2026). A partir de ${IRS_RENT.moderateUntil + 1}, a regra volta a depender da duração: ${fmt.pct(IRS_RENT.base, 0)} até 4 anos, ${fmt.pct(IRS_RENT.base - IRS_RENT.cut5, 0)} de 5 a 9, ${fmt.pct(IRS_RENT.base - IRS_RENT.cut10, 0)} com 10 ou mais.`);
  else li.push(`Acima de ${fmt.eur(IRS_RENT.moderateMax)}/mês, o IRS depende da duração do contrato: ${fmt.pct(IRS_RENT.base, 0)} até 4 anos, ${fmt.pct(IRS_RENT.base - IRS_RENT.cut5, 0)} de 5 a 9, ${fmt.pct(IRS_RENT.base - IRS_RENT.cut10, 0)} com 10 ou mais.`);
  if (marg != null && short.englobado != null) li.push(short.englobado < short.tax ? `Com a tua taxa marginal de ${fmt.n(marg, marg % 1 ? 1 : 0)}%, englobar as rendas no IRS pagaria cerca de ${fmt.eur(short.englobado)} em 10 anos, menos do que a taxa autónoma num contrato curto (${fmt.eur(short.tax)}): vale a pena simular as duas opções na declaração.` : `Com a tua taxa marginal de ${fmt.n(marg, marg % 1 ? 1 : 0)}%, englobar as rendas pagaria mais do que a taxa autónoma: fica com a taxa autónoma.`);
  if (med) {
    const pos = gdRentPos(rent / area, m);
    li.push(`A renda de ${fmt.eur(rent)}/mês dá ${fmt.eur2(rent / area)}/m²; a mediana dos contratos novos em ${esc(med.where)} é ${fmt.eur2(med.ppm)}/m² (${fmt.eur(med.v)} para ${fmt.n(area, 0)} m²${med.year ? `, ${esc(med.year)}` : ''})${pos ? ` — no concelho fica ${pos.txt}` : ''}.${pos && pos.k === 'high' ? ' Acima do 3.º quartil, conta com mais tempo vazio.' : ''}`);
  }
  li.push(`Atualização: num contrato em curso, a renda pode subir no máximo ${fmt.n((RENT_COEF.value - 1) * 100, 2)}% em ${RENT_COEF.year} (coeficiente do INE), para ${fmt.eur(rent * RENT_COEF.value)}/mês, se o contrato não disser outra coisa. As contas acima assumem esta subida todos os anos.`);
  if (value) li.push(`Rendibilidade: ${fmt.pct((rent * 12) / value, 1)} bruta e ${fmt.pct(best.first.net / value, 1)} líquida de custos e IRS no 1.º ano (sobre ${fmt.eur(value)}).`);
  out.innerHTML = `<div class="table-wrap"><table class="ol-table g-table"><thead><tr><th>Duração do contrato</th><th>IRS sobre as rendas</th><th>Líquido no 1.º ano</th><th>Líquido em 10 anos</th><th>Face a um contrato curto</th></tr></thead><tbody>${rows}</tbody></table></div>
    <ul class="im-list">${li.map((x) => `<li>${x}</li>`).join('')}</ul>
    <p class="muted">Líquido = rendas (menos ${fmt.n(gdNum(f, 'vac') ?? 1, 0)} mês vazio por ano) − IMI (${fmt.eur(imi)}/ano: ${vpt ? 'VPT' : value ? 'valor da casa (por excesso: indica o VPT)' : 'mediana de venda × área (por excesso: indica o VPT)'} × ${imiPct(rate)}${m.imi_rate == null ? ', taxa mínima legal' : ''}) − condomínio − seguro − manutenção − IRS. O IRS incide sobre a renda menos IMI, condomínio e manutenção; os juros do crédito não se deduzem. Regras de ${TAX_YEAR}: confirma com as Finanças ou um contabilista.</p>`;
}

// 3) inquilino
function gtRender() {
  const f = $('#gt-form'), out = $('#gt-out'), m = gdMuni(f);
  if (!m) { out.innerHTML = '<p class="muted">Escolhe um concelho da lista.</p>'; return; }
  const pr = f.par.value && PARBY[f.par.value] ? PARBY[f.par.value] : null, area = gdNum(f, 'area') || 70, rent = gdNum(f, 'rent'), inc = gdNum(f, 'income');
  const med = gdRent(m, pr, area);
  if (!med) { out.innerHTML = `<p class="banner">O INE não publica rendas para ${esc(m.name)} (poucos contratos).</p>`; return; }
  if (!rent) { out.innerHTML = `<p class="muted">Indica a renda pedida. Para ${fmt.n(area, 0)} m² em ${esc(med.where)}, a mediana dos contratos novos é ${fmt.eur(med.v)}/mês.</p>`; return; }
  const ppm = rent / area, pos = gdRentPos(ppm, m), rel = rent / med.v - 1;
  const tiles = [gdTile('Renda pedida', `${fmt.eur(rent)}/mês`, `${fmt.eur2(ppm)}/m²`),
    gdTile(`Mediana (${med.where})`, `${fmt.eur(med.v)}/mês`, `${fmt.eur2(med.ppm)}/m², contratos novos${med.year ? ` ${esc(med.year)}` : ''}`),
    gdTile('Face à mediana', fmt.spct(rel, 0), Math.abs(rel) < 0.1 ? 'em linha' : rel > 0 ? 'mais cara' : 'mais barata')];
  if (m.rent_q1 != null) tiles.push(gdTile(`Metade dos contratos em ${m.name}`, `${fmt.eur(m.rent_q1 * area)}–${fmt.eur(m.rent_q3 * area)}`, `${fmt.eur2(m.rent_q1)}–${fmt.eur2(m.rent_q3)}/m²`));
  if (inc) tiles.push(gdTile('Peso no rendimento', fmt.pct(rent / inc, 0), rent / inc > 0.35 ? 'acima de 35%: apertado' : 'até 35%'));
  const li = [];
  if (pos) li.push(`No concelho, esta renda fica ${pos.txt}.${pos.k === 'high' ? ' Pode justificar-se (casa renovada, mobilada, com garagem, zona muito procurada), mas é um bom argumento para negociar — e não deixes que o valor pedido sirva de âncora (Kahneman): compara com a mediana e os quartis.' : pos.k === 'low' ? ' É barata para a zona: confirma o estado da casa e o que inclui.' : ''}`);
  if (pr && pr.rent == null) li.push(`O INE não publica a renda da freguesia ${esc(pr.name)} (poucos contratos): a comparação é com o concelho.`);
  li.push(`Depois de assinar: num contrato em curso, a renda pode subir no máximo ${fmt.n((RENT_COEF.value - 1) * 100, 2)}% em ${RENT_COEF.year} (coeficiente do INE): ${fmt.eur(rent * RENT_COEF.value)}/mês, se o contrato não disser outra coisa. Lê a cláusula de atualização antes de assinar.`);
  if (m.rent_growth_1y != null) li.push(`Em ${esc(m.name)}, a renda dos contratos novos variou ${fmt.spct(m.rent_growth_1y, 0)} no último ano${m.rent_fc != null && m.rent != null ? `; a previsão para ${m.rent_fc_year} é ${fmt.spct(m.rent_fc / m.rent - 1, 0)}` : ''}.`);
  // mais barato perto: freguesias do mesmo concelho e concelhos até X km
  const cheaper = [];
  if (PAR) PAR.rows.filter((r) => r.dico === m.dico && r.rent != null && r.rent * area < rent * 0.9 && (!pr || r.code !== pr.code))
    .sort((a, b) => a.rent - b.rent).slice(0, 3).forEach((r) => cheaper.push(`freguesia ${esc(r.name)}: ${fmt.eur(r.rent * area)}/mês`));
  const C = gCentroids(), km = gdNum(f, 'km') || 25;
  if (C && C[m.dico]) MUNIS.filter((x) => x.dico !== m.dico && x.rent != null && C[x.dico] && gKm(C[m.dico], C[x.dico]) <= km && x.rent * area < rent * 0.9)
    .map((x) => ({ x, d: gKm(C[m.dico], C[x.dico]) })).sort((a, b) => a.x.rent - b.x.rent).slice(0, 4)
    .forEach(({ x, d }) => cheaper.push(`<a class="lnk" href="#c-${x.dico}">${esc(x.name)}</a> (a ~${fmt.n(d, 0)} km): ${fmt.eur(x.rent * area)}/mês`));
  li.push(cheaper.length ? `Mais barato perto (medianas para ${fmt.n(area, 0)} m², pelo menos 10% abaixo da renda pedida): ${cheaper.join('; ')}.` : `Não há concelhos até ${fmt.n(km, 0)} km nem freguesias com mediana pelo menos 10% abaixo desta renda.`);
  out.innerHTML = `<div class="stats">${tiles.join('')}</div><ul class="im-list">${li.map((x) => `<li>${x}</li>`).join('')}</ul>
    <p class="muted">As medianas do INE são as rendas dos contratos novos declarados às Finanças, de todas as tipologias, e costumam ficar abaixo dos valores pedidos nos anúncios. A casa concreta (estado, mobília, garagem, andar, vista) pode justificar diferenças grandes.</p>`;
}

// 4) vender, arrendar ou manter
function gvRender() {
  const f = $('#gv-form'), out = $('#gv-out'), m = gdMuni(f);
  if (!m) { out.innerHTML = '<p class="muted">Escolhe um concelho da lista.</p>'; return; }
  const pr = f.par.value && PARBY[f.par.value] ? PARBY[f.par.value] : null, area = gdNum(f, 'area') || 90;
  const estV = pr && pr.price != null ? pr.price * area : m.price != null ? m.price * area : null;
  const value = gdNum(f, 'value') || estV, med = gdRent(m, pr, area), rent = gdNum(f, 'rent') || (med ? med.v : null);
  if (!value || !rent) { out.innerHTML = `<p class="banner">Sem ${!value ? 'preço' : 'renda'} publicado para ${esc(m.name)}: indica-o nos campos.</p>`; return; }
  const buy = gdNum(f, 'buy'), rate0 = m.imi_rate ?? 0.003, vpt = gdNum(f, 'vpt');
  const o = { value, sellCost: (gdNum(f, 'sell') ?? 5) / 100, balance: gdNum(f, 'bal') || 0, rate: gdNum(f, 'rate') ?? affRateNow(), yearsLeft: gdNum(f, 'left') || 20,
    buyCost: buy != null ? buy * (gdNum(f, 'coef') || 1) + (gdNum(f, 'buyexp') || 0) : value * 0.5, hpp: f.hpp.checked, reinvest: f.reinv.checked, marginal: (gdNum(f, 'marg') ?? 35) / 100, rent, vacancy: gdNum(f, 'vac') ?? 1,
    imi: (vpt || value) * rate0, condo: gdNum(f, 'condo') ?? 30, ins: gdNum(f, 'ins') ?? 150, maint: (gdNum(f, 'maint') ?? 5) / 100, contractYears: gdNum(f, 'cy') || 1,
    priceGrowth: (gdNum(f, 'pg') ?? 2) / 100, rentGrowth: RENT_COEF.value - 1, altRate: (gdNum(f, 'alt') ?? 2) / 100, horizon: Math.round(gdNum(f, 'hz') || 10), startYear: new Date().getFullYear() };
  const H = holdOptions(o), N = o.horizon;
  const opts = [['Vender já', H.sell.wealth, `recebes hoje ${fmt.eur(H.now)} (venda − custos − crédito${H.cgt0 > 0 ? ` − ${fmt.eur(H.cgt0)} de mais-valias` : ''}) e pões a render ${fmt.pct(o.altRate, 1)}/ano`],
    ['Arrendar e vender daqui a ' + N + ' anos', H.rent.wealth, `rendas líquidas ${H.rent.rows[0].cf >= 0 ? '+' : '−'}${fmt.eur(Math.abs(H.rent.rows[0].cf / 12))}/mês no 1.º ano (depois da prestação); venda a ${fmt.eur(H.rent.sale)}${H.rent.cgt > 0 ? `, ${fmt.eur(H.rent.cgt)} de mais-valias` : ''}`],
    ['Manter vazia e vender daqui a ' + N + ' anos', H.keep.wealth, `custos de ${fmt.eur(Math.abs(H.keep.rows[0].cf / 12))}/mês no 1.º ano (IMI, condomínio, seguro${o.balance ? ', prestação' : ''})`]];
  const best = opts.reduce((a, b) => (b[1] > a[1] ? b : a));
  const tiles = opts.map(([l, w, c]) => gdTile(l, fmt.eur(w), c)).join('');
  const pgs = [-0.02, 0, 0.02, 0.04];
  const sens = `<div class="table-wrap"><table class="ol-table g-table"><thead><tr><th>Ao fim de ${N} anos, se a casa…</th>${pgs.map((g) => `<th>${fmt.spct(g, 0)}/ano</th>`).join('')}</tr></thead><tbody>${['Vender já', 'Arrendar', 'Manter vazia'].map((l, i) => `<tr><td>${l}</td>${pgs.map((g) => { const h = holdOptions({ ...o, priceGrowth: g }); const w = [h.sell.wealth, h.rent.wealth, h.keep.wealth]; const top = Math.max(...w); return `<td${w[i] === top ? ' class="g-best"' : ''}>${fmt.eur(w[i])}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
  const li = [];
  li.push(`Com estes pressupostos, a opção que deixa mais património ao fim de ${N} anos é <b>${best[0].toLowerCase()}</b>. A diferença depende sobretudo da valorização da casa face ao que o dinheiro renderia — vê a tabela.`);
  li.push(H.cgt0 > 0 ? `Mais-valias se venderes já: ~${fmt.eur(H.cgt0)} (50% do ganho à tua taxa marginal${buy == null ? '; sem o preço de compra, assumi metade do valor atual — indica-o' : ''}). ${gdNum(f, 'coef') ? ` Com o coeficiente de desvalorização da moeda de ${fmt.n(gdNum(f, 'coef'), 2)} aplicado ao preço de compra.` : ' Sem o coeficiente de desvalorização da moeda é por excesso: em casas detidas há mais de 24 meses, o preço de compra é multiplicado pelo coeficiente do ano da compra (Portaria anual das Finanças; a de 2026 ainda não saiu — a mais recente é a Portaria 382/2025/1).'}`
    : o.hpp && o.reinvest ? 'Sem mais-valias na venda de hoje: era habitação própria e reinvestes noutra (confirma os prazos de reinvestimento com as Finanças).' : 'Sem mais-valias na venda de hoje (sem ganho).');
  if (buy != null) li.push(value < buy ? `Custo afundado e aversão à perda (Kahneman e Tversky): vender abaixo dos ${fmt.eur(buy)} que pagaste custa mais a aceitar do que ganhar o mesmo valor, mas o que pagaste já não volta — a decisão depende só do valor de hoje e do que cada opção rende daqui para a frente, que é o que a tabela compara. O preço de compra só conta para os impostos.` : 'O que pagaste só conta para os impostos: a decisão compara o que cada opção rende daqui para a frente, não o que a casa custou.');
  if (o.hpp) li.push('Se a arrendares ou deixares vazia, deixa de ser habitação própria: na venda mais tarde, as contas assumem mais-valias sem isenção.');
  li.push(`Arrendar: ${fmt.eur(rent)}/mês${med && !gdNum(f, 'rent') ? ` (mediana de ${esc(med.where)} × ${fmt.n(area, 0)} m²)` : ''}, ${fmt.n(o.vacancy, 0)} mês vazio por ano, IRS de ${fmt.pct(irsRentRate(rent, o.contractYears, o.startYear), 0)} em ${o.startYear}, subida da renda de ${fmt.n((RENT_COEF.value - 1) * 100, 2)}%/ano.`);
  if (!gdNum(f, 'value')) li.push(`Valor de venda: ${pr && pr.price != null ? `mediana da freguesia ${esc(pr.name)}` : `mediana de ${esc(m.name)}`} × área (${fmt.eur(value)}). A tua casa pode valer bastante mais ou menos: indica uma avaliação, se tiveres.`);
  out.innerHTML = `<div class="stats">${tiles}</div><p class="muted">Património ao fim de ${N} anos: o que fica da venda, mais o dinheiro que entrou e saiu pelo caminho, a render ${fmt.pct(o.altRate, 1)}/ano.</p>${sens}<ul class="im-list">${li.map((x) => `<li>${x}</li>`).join('')}</ul>
    <p class="muted">Simplificações: valores nominais; mais-valias de residente; o crédito é pago com a venda; não inclui obras, tempo e trabalho de ser senhorio, nem o risco de incumprimento do inquilino. Não é aconselhamento financeiro ou fiscal.</p>`;
}

// 5) primeira casa até aos 35 anos
function gyRender() {
  const f = $('#gy-form'), out = $('#gy-out'), m = gdMuni(f), area = gdNum(f, 'area');
  const price = gdNum(f, 'price') || (m && area && m.price != null ? m.price * area : null);
  if (!price) { out.innerHTML = '<p class="muted">Indica o preço da casa (ou um concelho e a área, para usar a mediana).</p>'; return; }
  const young = f.young.checked, owner = f.owner.checked, irs9 = f.irs9.checked, inc = gdNum(f, 'income'), sav = gdNum(f, 'savings') || 0;
  const rate = gdNum(f, 'rate') ?? affRateNow(), ra = m ? islands(m.dico) : false;
  const G = YOUNG_GUARANTEE, today = new Date().toISOString().slice(0, 10), open = today <= G.until;
  const eligG = young && !owner && !irs9 && price <= G.maxPrice && open;
  const P = youngPlan({ price, savings: sav, income: inc, rate, closing: 1000, ra, guarantee: eligG, young: young && !owner });
  const A = P.aid, N = P.none;
  const col = (x, title) => `<div class="stat"><span class="muted">${title}</span><b>${fmt.eur(x.cash)} à cabeça</b><span class="ctx">entrada ${fmt.eur(x.down)} (${fmt.pct(x.down / price, 0)}) + IMT ${fmt.eur(x.taxes.imt)} + Imposto do Selo ${fmt.eur(x.taxes.isb + x.taxes.isl)} + escritura ~${fmt.eur(1000)}<br>crédito ${fmt.eur(x.loan)} a ${x.years} anos: <b>${fmt.eur(x.pay)}/mês</b>${inc ? ` (${fmt.pct(x.pay / inc, 0)} do rendimento)` : ''}${x.short > 0 ? `<br>⚠ faltam ${fmt.eur(x.short)} de poupança` : ''}</span></div>`;
  const [yf, yp] = ra ? [Math.round(YOUNG_FULL * 1.25), Math.round(YOUNG_PART * 1.25)] : [YOUNG_FULL, YOUNG_PART];
  const ok = (b) => (b ? '✓' : '✗');
  const li = [];
  const imtOk = young && !owner;
  li.push(`${ok(imtOk && price <= yp)} <b>IMT e Imposto do Selo da compra</b>: ${!imtOk ? 'sem isenção (só para quem tem até 35 anos e compra a primeira habitação própria e permanente).' : price <= yf ? `isentos (preço até ${fmt.eur(yf)}): poupas ${fmt.eur(N.taxes.imt + N.taxes.isb)}.` : price <= yp ? `isenção parcial (entre ${fmt.eur(yf)} e ${fmt.eur(yp)} paga-se só sobre o excesso): poupas ${fmt.eur(N.taxes.imt + N.taxes.isb - A.taxes.imt - A.taxes.isb)}.` : `sem isenção acima de ${fmt.eur(yp)}.`} O Imposto do Selo do crédito (0,6%) paga-se sempre.`);
  li.push(`${ok(eligG)} <b>Garantia pública do Estado</b> (até ${fmt.pct(G.share, 0)} do valor, para o banco poder financiar até 100%): ${eligG ? 'cumpres as condições que indicaste' : [!young ? 'só até aos 35 anos' : null, owner ? 'não pode ter outra casa em nome próprio' : null, irs9 ? 'o rendimento tem de ficar até ao 8.º escalão do IRS' : null, price > G.maxPrice ? `o preço tem de ser até ${fmt.eur(G.maxPrice)}` : null, !open ? `aplicava-se a contratos até ${G.until.split('-').reverse().join('/')}: confirma se foi prorrogada` : null].filter(Boolean).join('; ')}.${eligG ? ` O banco não é obrigado a dar 100%: a garantia é pedida ao banco, que avalia o teu crédito como os outros. Aplica-se a contratos assinados até ${G.until.split('-').reverse().join('/')} (faltam ${Math.ceil((new Date(G.until) - new Date(today)) / 864e5)} dias), salvo prorrogação no Orçamento do Estado para 2027.` : ''}`);
  li.push(`${ok(young)} <b>Prazo de 40 anos</b> (regra do Banco de Portugal para quem tem até 35 anos; 35 anos para os outros): a prestação baixa, mas pagas mais juros no total (${fmt.eur(A.pay * A.years * 12 - A.loan)} em ${A.years} anos, contra ${fmt.eur(annuity(A.loan, rate, 30) * 360 - A.loan)} a 30 anos).`);
  if (inc) li.push(`${ok(A.dstiOk)} <b>Teste do Banco de Portugal</b>: com a taxa +${fmt.n(BDP.shock, 1)} p.p., a prestação seria ${fmt.eur(A.payStress)}/mês, ${fmt.pct(A.payStress / inc, 0)} do rendimento (máximo ${fmt.pct(BDP.dsti, 0)}).${A.dstiOk ? '' : ' Acima do limite, o banco não aprova este crédito: casa mais barata, mais entrada ou mais rendimento.'}`);
  if (m && area && !gdNum(f, 'price')) li.push(`Preço: mediana de ${esc(m.name)} (${fmt.eur(m.price)}/m²) × ${fmt.n(area, 0)} m².`);
  out.innerHTML = `<div class="stats">${col(A, 'Com os apoios')}${col(N, 'Sem os apoios (entrada de 10%, 30 anos)')}</div><ul class="im-list">${li.map((x) => `<li>${x}</li>`).join('')}</ul>
    <p class="muted">Taxa de ${fmt.n(rate, 2)}%. A poupança paga primeiro os impostos e a escritura e o resto vai para a entrada. Regras de ${TAX_YEAR} (Decreto-Lei 44/2024 e Portaria 236-A/2024 para a garantia; isenções de IMT e Imposto do Selo para jovens): há mais condições (domicílio fiscal em Portugal, não ser dependente, nunca ter usado a garantia); confirma com o banco e as Finanças. Com compradores de idades diferentes, a isenção aplica-se à parte de quem tem até 35 anos.</p>`;
}

// terreno: o que está num ponto (API OGC da DGT, consultada do browser) e a freguesia pelas fronteiras do painel
const DGT_API = 'https://ogcapi.dgterritorio.gov.pt';
const DGT_LAYERS = [
  ['crus', 'Classificação do solo no PDM (Carta do Regime de Uso do Solo)'],
  ['srup_ran', 'Reserva Agrícola Nacional (RAN)'],
  ['srup_ren_areal', 'Reserva Ecológica Nacional (REN)'],
  ['srup_areas_protegidas', 'Área protegida'],
  ['srup_zec', 'Rede Natura 2000 — Zona Especial de Conservação'],
  ['srup_zpe', 'Rede Natura 2000 — Zona de Proteção Especial'],
  ['srup_perigosidade_inc_rural', 'Perigosidade de incêndio rural'],
  ['cadastro', 'Cadastro predial'],
];
let PARGEO = null;
function inRing(x, y, ring) {
  let ins = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}
async function parishAt(lat, lon) {
  if (!PARGEO) PARGEO = await j('data/freguesias.geojson').catch(() => null);
  if (!PARGEO) return null;
  for (const f of PARGEO.features) {
    const g = f.geometry; if (!g) continue;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    if (polys.some((p) => inRing(lon, lat, p[0]) && !p.slice(1).some((h) => inRing(lon, lat, h)))) return f.properties;
  }
  return null;
}
async function dgtAt(lat, lon) {
  const e = 0.00005, bbox = `${lon - e},${lat - e},${lon + e},${lat + e}`;
  const one = async ([id, label]) => {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 20000);
    try {
      const r = await fetch(`${DGT_API}/collections/${id}/items?f=json&limit=5&bbox=${bbox}`, { signal: ctl.signal });
      if (!r.ok) throw new Error(r.status);
      return { id, label, feats: ((await r.json()).features || []).map((x) => x.properties || {}) };
    } catch (err) { return { id, label, error: String(err.message || err) }; } finally { clearTimeout(timer); }
  };
  return Promise.all(DGT_LAYERS.map(one));
}
const srupLink = (p) => (p.serv_hiperligacao ? ` — <a class="lnk" href="${esc(encodeURI(p.serv_hiperligacao))}" target="_blank" rel="noopener">diploma</a>` : '');
async function gnPointSection(lat, lon, pr) {
  const box = $('#gn-point');
  if (!box) return;
  box.innerHTML = '<p class="muted">A perguntar à DGT o que está neste ponto…</p>';
  const R = await dgtAt(lat, lon), by = Object.fromEntries(R.map((x) => [x.id, x]));
  if (R.every((x) => x.error)) { box.innerHTML = `<h3>Neste ponto</h3><p class="banner">Não foi possível consultar a DGT agora (${esc(R[0].error)}). Tenta mais tarde, ou vê no <a href="https://snit.dgterritorio.gov.pt/" target="_blank" rel="noopener">SNIT</a>.</p>`; return; }
  const li = [];
  const c = by.crus;
  if (c && !c.error) {
    if (!c.feats.length) li.push('ℹ <b>PDM</b>: sem classificação da DGT neste ponto (pode ser fora do continente ou numa área sem carta uniformizada).');
    else {
      const x = c.feats[0], rustic = /r[uú]stico/i.test(x.classe_2021 || '');
      li.push(`${rustic ? '⚠' : '✓'} <b>PDM — ${esc(x.classe_2021 || '—')}</b>, ${esc(x.categoria_2021 || '—')}: "${esc(x.designacao_no_plano || '')}" (${esc(x.municipio || '')}; PDM ${esc((x.situacao_pdm || '').toLowerCase())}, publicado em ${esc(String(x.data_pub_origem || '').slice(0, 10))}).${rustic ? ' Em solo rústico, construir habitação nova é em regra muito limitado (só nas exceções do regulamento do PDM): o método residual acima não se aplica sem isso.' : ''}${c.feats.length > 1 ? ' O ponto está perto do limite entre classes: confirma na planta.' : ''}`);
    }
  }
  const restr = ['srup_ran', 'srup_ren_areal', 'srup_areas_protegidas', 'srup_zec', 'srup_zpe'].map((id) => by[id]).filter((x) => x && !x.error && x.feats.length);
  const failed = ['srup_ran', 'srup_ren_areal', 'srup_areas_protegidas', 'srup_zec', 'srup_zpe'].filter((id) => by[id] && by[id].error);
  if (restr.length) restr.forEach((x) => li.push(`⚠ <b>${esc(x.label)}</b>: ${esc(x.feats[0].designacao || x.feats[0].tipologia || '')}${srupLink(x.feats[0])}. Construir aqui depende de parecer ou é interdito — confirma na câmara.`));
  else li.push(`✓ Não está em RAN, REN, área protegida nem Rede Natura, segundo as servidões publicadas pela DGT${failed.length ? ` (sem resposta para: ${failed.map((id) => by[id].label).join(', ')})` : ''}.`);
  const fire = by.srup_perigosidade_inc_rural;
  if (fire && !fire.error && fire.feats.length) {
    const t = fire.feats.map((x) => x.tipologia).filter(Boolean)[0];
    li.push(t ? `${/alta/i.test(t) ? '⚠' : 'ℹ'} <b>Perigosidade de incêndio rural: ${esc(t)}</b>.${/alta/i.test(t) ? ' Em perigosidade alta ou muito alta, construir fora de solo urbano está muito condicionado (regime de gestão integrada de fogos rurais).' : ''}` : 'ℹ Perigosidade de incêndio rural: sem classe atribuída neste ponto (habitual em zona urbana).');
  }
  const cad = by.cadastro;
  if (cad && !cad.error) li.push(cad.feats.length ? `ℹ <b>Cadastro predial</b>: prédio ${esc(cad.feats[0].label || cad.feats[0].nationalcadastralreference || '')}, ${fmt.n(cad.feats[0].areavalue, 0)} m² cadastrados.` : 'ℹ Sem cadastro geométrico neste ponto (só existe em parte do país): a área é a da caderneta.');
  const fl = floodTxt(pr);
  if (fl) li.push(fl);
  box.innerHTML = `<h3>Neste ponto (${fmt.n(lat, 5)}, ${fmt.n(lon, 5)})</h3><ul class="im-list">${li.map((x) => `<li>${x}</li>`).join('')}</ul><p class="muted">Dados da DGT (API OGC: Carta do Regime de Uso do Solo dos PDM e servidões e restrições de utilidade pública), consultados agora, num raio de ~5 m. São cartas de síntese: o que vale é o PDM em vigor e a informação da câmara.</p>`;
}
async function gnLocate(lat, lon) {
  const f = $('#gn-form');
  f.ll.value = `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
  const p = await parishAt(lat, lon);
  if (p && p.code) {
    const m = BY[String(p.code).slice(0, 4)];
    if (m) { f.conc.value = m.name; await gdParishes(f); if (PARBY[p.code]) f.par.value = p.code; }
  }
}

// 6) terreno para construir (método residual)
const LAND_DEF = { cost: 1500, soft: 12, sales: 5, margin: 15, rate: 5, years: 2.5, eff: { apt: 80, house: 90 } };
function gnRender() {
  const f = $('#gn-form'), out = $('#gn-out'), m = gdMuni(f);
  if (!m) { out.innerHTML = '<p class="muted">Escolhe um concelho da lista.</p>'; return; }
  const pr = f.par.value && PARBY[f.par.value] ? PARBY[f.par.value] : null, kind = f.kind.value;
  const area = gdNum(f, 'area'), iu = gdNum(f, 'iu'), abc = gdNum(f, 'abc') || (area && iu ? area * iu : null);
  if (!abc) {
    out.innerHTML = '<p class="muted">Indica a área de construção permitida (ou a área do terreno e o índice de utilização do PDM) para as contas.</p><div id="gn-point"></div>';
    const ll = parseLL(f.ll.value);
    if (ll) gnPointSection(ll[0], ll[1], pr).catch((x) => console.error(x));
    return;
  }
  // preço de venda: casas novas do concelho (INE); na freguesia, ajustado pela relação entre a freguesia e o concelho
  const prem = (() => { const xs = MUNIS.map((x) => x.new_premium).filter((v) => v != null).sort((a, b) => a - b); return xs.length ? xs[Math.floor(xs.length / 2)] : 0.15; })();
  let sale = gdNum(f, 'sale'), saleSrc = 'o que indicaste';
  if (!sale) {
    const base = m.price_new != null ? m.price_new : m.price != null ? m.price * (1 + prem) : null;
    if (base == null) { out.innerHTML = `<p class="banner">Sem preços publicados para ${esc(m.name)}: indica o preço de venda por m².</p>`; return; }
    const adj = pr && pr.price != null && m.price ? pr.price / m.price : 1;
    sale = base * adj;
    saleSrc = `${m.price_new != null ? `mediana das casas novas vendidas em ${esc(m.name)}` : `mediana de todas as casas de ${esc(m.name)} + ${fmt.pct(prem, 0)} (prémio mediano das casas novas no país)`}${adj !== 1 ? `, ajustada à freguesia ${esc(pr.name)} (${fmt.spct(adj - 1, 0)} face ao concelho)` : ''}, INE`;
  }
  const num = (k, d) => gdNum(f, k) ?? d;
  const o = { abc, eff: num('eff', LAND_DEF.eff[kind]) / 100, sale, cost: num('cost', LAND_DEF.cost), soft: num('soft', LAND_DEF.soft) / 100,
    sales: num('sales', LAND_DEF.sales) / 100, margin: num('margin', LAND_DEF.margin) / 100, rate: num('rate', LAND_DEF.rate), years: num('years', LAND_DEF.years),
    closing: 1000, rustic: f.rustic.checked, asking: gdNum(f, 'asking') };
  const r = landResidual(o);
  const tiles = [gdTile('Valor máximo do terreno', fmt.eur(r.max), `${fmt.eur(r.maxPerM2)}/m² de construção · ${fmt.pct(r.landShare, 0)} do valor das casas`),
    gdTile('Valor das casas a construir', fmt.eur(r.gdv), `${fmt.n(abc * o.eff, 0)} m² vendáveis × ${fmt.eur(sale)}/m²`),
    gdTile('Custo da obra', fmt.eur(r.build + r.soft), `${fmt.n(abc, 0)} m² × ${fmt.eur(o.cost)}/m² + ${fmt.pct(o.soft, 0)} projetos, licenças e taxas`)];
  if (o.asking != null) {
    tiles.push(gdTile('Ao preço pedido', `margem ${fmt.pct(r.marginAtAsking, 0)}`, `${o.asking > r.max ? `${fmt.pct(o.asking / r.max - 1, 0)} acima` : `${fmt.pct(1 - o.asking / (r.max || 1), 0)} abaixo`} do valor máximo; impostos do terreno ${fmt.eur(r.landTaxes)}`));
    tiles.push(gdTile('Preço de venda necessário', `${fmt.eur(r.saleNeeded)}/m²`, `para ${fmt.pct(o.margin, 0)} de margem pagando o preço pedido (mercado: ${fmt.eur(sale)}/m²)`));
  }
  const ks = [-0.1, 0, 0.1];
  const sens = `<div class="table-wrap"><table class="ol-table g-table"><thead><tr><th>Valor máximo do terreno</th>${ks.map((k) => `<th>venda ${fmt.eur(sale * (1 + k))}/m²</th>`).join('')}</tr></thead><tbody>${ks.map((kc) => `<tr><td>construção ${fmt.eur(o.cost * (1 + kc))}/m²</td>${ks.map((kv) => { const x = landResidual({ ...o, asking: null, cost: o.cost * (1 + kc), sale: sale * (1 + kv) }).max; return `<td${o.asking != null && x >= o.asking ? ' class="g-best"' : ''}>${fmt.eur(x)}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
  const li = [];
  if (o.asking != null) li.push(o.asking <= r.max ? `Ao preço pedido, com estes pressupostos, o projeto deixa ${fmt.pct(r.marginAtAsking, 0)} de margem (pretendida: ${fmt.pct(o.margin, 0)}): o preço é compatível com construir e vender.` : r.marginAtAsking > 0 ? `O preço pedido está acima do que o projeto paga com ${fmt.pct(o.margin, 0)} de margem: a margem desce para ${fmt.pct(r.marginAtAsking, 0)}. Só compensa se venderes a ${fmt.eur(r.saleNeeded)}/m² ou construíres mais barato.` : `Ao preço pedido, o projeto perde dinheiro com estes pressupostos: precisaria de vender a ${fmt.eur(r.saleNeeded)}/m².`);
  li.push(`Preço de venda: ${saleSrc}. Casas novas vendem-se em média ${m.new_premium != null ? `${fmt.pct(m.new_premium, 0)} acima das existentes em ${esc(m.name)}` : 'acima das existentes'}.${m.fc_growth_12m != null ? ` Previsão do preço no concelho a 12 meses: ${fmt.spct(m.fc_growth_12m, 1)} (as obras demoram ${fmt.n(o.years, 1)} anos: o preço na altura da venda pode ser outro).` : ''}`);
  const zone = [];
  if (m.band) zone.push(`risco de correção dos preços ${BAND_LABEL[m.band].toLowerCase()} no painel`);
  if (m.val_count != null) zone.push(`${fmt.n(m.val_count, 0)} avaliações bancárias em 3 meses (mercado com movimento)`);
  if (m.migration_balance != null) zone.push(`saldo migratório de ${m.migration_balance >= 0 ? '+' : ''}${fmt.n(m.migration_balance, 0)} pessoas/ano`);
  if (pr && pr.lic_3y != null) zone.push(`${fmt.n(pr.lic_3y, 0)} casas novas licenciadas na freguesia nos últimos 3 anos (${fmt.n(pr.lic_new, 0)} em ${pr.lic_year}${pr.lic_per_100 != null ? `; ${fmt.n(pr.lic_per_100, 1)} por 100 casas existentes` : ''}): concorrência a caminho`);
  if (zone.length) li.push(`A zona: ${zone.join('; ')}.`);
  const fl = floodTxt(pr);
  if (fl) li.push(fl);
  if (m.rent != null) {
    const rentY = (m.rent * abc * o.eff * 12) / (r.build + r.soft + (o.asking ?? r.max) * (1 + r.tx));
    li.push(`Construir para arrendar em vez de vender: com a renda mediana de ${esc(m.name)} (${fmt.eur2(m.rent)}/m²), daria ${fmt.pct(rentY, 1)} brutos por ano sobre terreno, impostos e obra.`);
  }
  out.innerHTML = `<div class="stats">${tiles.join('')}</div>${sens}<ul class="im-list">${li.map((x) => `<li>${x}</li>`).join('')}</ul>
    <div id="gn-point"></div>
    <p class="muted">Método residual: valor das casas − construção − projetos, licenças e taxas − comercialização (${fmt.pct(o.sales, 0)}) − margem do promotor (${fmt.pct(o.margin, 0)}) − juros (${fmt.n(o.rate, 1)}%/ano durante ${fmt.n(o.years, 1)} anos sobre o terreno e metade da obra) − IMT (${o.rustic ? '5%, rústico' : '6,5%, terreno para construção'}) e Imposto do Selo (0,8%) e escritura. O custo de construção é um pressuposto teu (o INE só publica a variação, não o valor). Antes de comprar: confirma na câmara o que se pode construir (certidão ou pedido de informação prévia), se o terreno está em RAN ou REN, as infraestruturas (água, esgotos, arruamento) e as taxas municipais. Não é uma avaliação nem aconselhamento.</p>`;
  const ll = parseLL(f.ll.value);
  if (ll) gnPointSection(ll[0], ll[1], pr).catch((x) => console.error(x));
}

// ---------- ideias dos livros, em números (partilhado por Investir e pelos guias)
// cenário de crise com dados reais: maior queda dos preços desde 2008 (INE/Eurostat) e maior subida da Euribor 12M num ano
function crisisScenario() {
  const S = (NAT && NAT.series) || {};
  const dd = histDrawdown(S.hpi, '2007', '2014'), ddr = histDrawdown(S.hpi_real, '2007', '2014'), er = maxRise12(S.euribor_12m);
  if (!dd || !er) return null;
  return { drop: -dd.drop, dropReal: ddr ? -ddr.drop : null, dd, er, rentDrop: 0.10, vacancy: 6, rateUp: er.rise };
}
const crisisTxt = (C) => `preços −${fmt.n(C.drop * 100, 1)}% (${qpt(C.dd.peakQ)} → ${qpt(C.dd.troughQ)}, a maior queda desde 2008 na série do INE/Eurostat${C.dropReal ? `; −${fmt.n(C.dropReal * 100, 1)}% descontada a inflação` : ''}), Euribor +${fmt.n(C.rateUp, 1)} p.p. num ano (a maior subida da Euribor a 12 meses na série do BCE, desde ${String(NAT.series.euribor_12m[0][0]).slice(0, 4)}: ${esc(C.er.from)} → ${esc(C.er.to)}) e, como pressupostos, renda −10% e 6 meses vazia no 1.º ano`;
// margem de segurança (Graham): €/m² pago face às referências da zona
function safetyRows(m, pr, ppm) {
  const refs = [];
  if (pr && pr.price != null) refs.push([`mediana de venda na freguesia ${pr.name}`, pr.price]);
  if (m.price != null) refs.push([`mediana de venda em ${m.name}`, m.price]);
  if (m.val_apt != null) refs.push(['avaliação bancária mediana de apartamentos', m.val_apt]);
  if (m.val_house != null) refs.push(['avaliação bancária mediana de moradias', m.val_house]);
  if (m.fv_price != null) refs.push(['valor de equilíbrio do painel (concelhos parecidos)', m.fv_price]);
  return refs.map(([label, ref]) => ({ label, ref, diff: ppm / ref - 1 }));
}
function safetyHtml(m, pr, ppm) {
  const R = safetyRows(m, pr, ppm);
  if (!R.length) return '';
  const below = R.filter((x) => x.diff < 0).length;
  return `<h3>Margem de segurança</h3><p class="muted">Benjamin Graham: comprar claramente abaixo do valor deixa margem para os erros de avaliação. Pagas ${fmt.eur(ppm)}/m²:</p>
    <div class="table-wrap"><table class="ol-table g-table"><thead><tr><th>Referência</th><th>€/m²</th><th>O preço fica</th></tr></thead><tbody>${R.map((x) => `<tr><td>${esc(x.label)}</td><td>${fmt.eur(x.ref)}</td><td>${x.diff <= 0 ? `✓ ${fmt.pct(-x.diff, 0)} abaixo` : `${x.diff > 0.15 ? '⚠' : '·'} ${fmt.pct(x.diff, 0)} acima`}</td></tr>`).join('')}</tbody></table></div>
    <p class="muted">${below === R.length ? 'Abaixo de todas as referências: há margem de segurança (confirma o estado da casa — às vezes o desconto tem razão).' : below ? 'Abaixo de algumas referências e acima de outras: margem pequena.' : 'Acima de todas as referências: estás a pagar um prémio. Pode ter razão (estado, localização, área), mas não há margem de segurança — negoceia ou confirma porquê. Cuidado com a ancoragem (Kahneman): o preço pedido é o primeiro número que ouves e puxa a negociação para cima; negoceia a partir das referências, não dele.'} As medianas misturam casas muito diferentes e o valor de equilíbrio é um modelo: são referências, não o valor desta casa.</p>`;
}
function investBooksHtml(o, r, v, m) {
  const altR = (v.alt ?? 3) / 100, T = investorTests(o, r, altR);
  const yields = MUNIS.map((x) => x.gross_yield).filter((x) => x != null).sort((a, b) => a - b), ymed = yields.length ? yields[Math.floor(yields.length / 2)] : null;
  const mk = (n, val, ref, okv, note = '') => `<tr><td>${n}</td><td>${val}</td><td>${okv == null ? '—' : okv ? '✓' : '✗'}</td><td class="muted">${ref}${note ? ` ${note}` : ''}</td></tr>`;
  const rows = [
    mk('Ativo ou passivo (Kiyosaki)', `${T.cfMonth >= 0 ? '+' : '−'}${fmt.eur(Math.abs(T.cfMonth))}/mês`, T.asset ? 'ativo: a renda paga tudo e sobra dinheiro todos os meses' : 'passivo no fluxo de caixa: tens de pôr dinheiro todos os meses (pode compensar na venda, mas depende da valorização)', T.asset),
    mk('Cap rate', fmt.pct(T.capRate, 1), `renda menos custos (antes de IRS e crédito) sobre o preço; ${T.posLeverage == null ? 'sem crédito' : T.posLeverage ? `acima da taxa do crédito (${fmt.n(o.rate, 2)}%): a dívida aumenta o retorno ("dívida boa")${T.capRate * 100 - o.rate < 0.5 ? ', mas por pouco — se a taxa subir, deixa de compensar' : ''}` : `abaixo da taxa do crédito (${fmt.n(o.rate, 2)}%): a dívida reduz o retorno`}`, T.posLeverage),
    mk('Cash-on-cash', T.coc == null ? '—' : fmt.spct(T.coc, 1), 'fluxo de caixa do 1.º ano sobre o dinheiro à cabeça', T.coc == null ? null : T.coc > 0),
    mk('Cobertura da prestação (DSCR)', T.dscr == null ? 'sem crédito' : fmt.n(T.dscr, 2), 'renda líquida de custos sobre as prestações; os bancos querem pelo menos 1,2–1,25', T.dscr == null ? null : T.dscr >= 1.2),
    mk('Regra do 1%', `${fmt.n(T.onePct * 100, 2)}%/mês`, `renda mensal ≥ 1% do preço (regra americana).${ymed != null ? ` Em Portugal, a rendibilidade bruta mediana dos concelhos é ${fmt.pct(ymed, 1)} por ano (${fmt.n(ymed * 100 / 12, 2)}%/mês): quase nenhum cumpre.` : ''}`, T.onePct >= 0.01),
    mk('Regra dos 50%', fmt.pct(T.opexRatio, 0), 'custos (IMI, condomínio, seguro, manutenção) e meses vazios ≤ metade da renda', T.opexRatio <= 0.5),
    mk('Custo de oportunidade (Bogle)', r.irr == null ? '—' : `TIR ${fmt.spct(r.irr, 1)} vs ${fmt.pct(altR, 1)}`, 'a alternativa que escolheste (depósitos, certificados de aforro, fundo de índices) — com menos trabalho e mais liquidez; a TIR inclui a valorização que pressupuseste', T.beatsAlt),
  ];
  let crisis = '';
  const C = crisisScenario();
  if (C) {
    const X = crisisTest(o, C, v.reserve || 0);
    const hold = X.cfMonth >= 0 ? 'o fluxo de caixa continuava positivo: aguentavas sem vender' : v.reserve ? (X.survives ? `a reserva de ${fmt.eur(v.reserve)} cobre o défice ${fmt.n(X.monthsCovered, 0)} meses: aguentavas mais de 2 anos sem vender` : `a reserva de ${fmt.eur(v.reserve)} só cobre o défice ${fmt.n(X.monthsCovered, 0)} meses: corrias o risco de ter de vender no pior momento`) : 'indica a reserva que te fica depois da compra para saber quantos meses aguentavas';
    crisis = `<h3>Teste de crise</h3><p>Com uma crise como as que Portugal já teve — ${crisisTxt(C)} — o fluxo de caixa passava a <b>${X.cfMonth >= 0 ? '+' : '−'}${fmt.eur(Math.abs(X.cfMonth))}/mês</b>${r.loan > 0 ? ` (prestação de ${fmt.eur(X.payStress)})` : ''}: ${hold}. Dois anos depois, a casa valeria ~${fmt.eur(X.value)}${X.balance > 0 ? ` com ${fmt.eur(X.balance)} de crédito em dívida (${fmt.pct(X.ltv, 0)} do valor${X.ltv > 1 ? ': devias mais do que a casa vale' : ''})` : ''}; vender aí deixava ${fmt.eur(X.sellNow)}: ${X.lossIfSold < 0 ? `perdias ${fmt.eur(-X.lossIfSold)} face ao` : `ficavas com ${fmt.eur(X.lossIfSold)} acima do`} que puseste à cabeça. Nassim Taleb: prepara-te para o cenário raro, não para o médio.</p>`;
  }
  const safety = v.price && v.area ? safetyHtml(m, null, v.price / v.area) : '<p class="muted">Indica o preço pedido e a área para ver a margem de segurança face às referências da zona.</p>';
  return `<h3>Teste do investidor</h3><p class="muted">Regras de livros de investimento (Kiyosaki, Turner, Keller, Bogle), com os números deste investimento no 1.º ano.</p>
    <div class="table-wrap"><table class="ol-table g-table"><thead><tr><th>Teste</th><th>Valor</th><th></th><th>O que quer dizer</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>${crisis}${safety}`;
}

// guia: liberdade financeira (Kiyosaki, FIRE)
function gfRender() {
  const f = $('#gf-form'), out = $('#gf-out'), target = gdNum(f, 'target');
  if (!target) { out.innerHTML = '<p class="muted">Indica o rendimento passivo mensal que queres.</p>'; return; }
  const have = gdNum(f, 'have') || 0, save = gdNum(f, 'save') || 0, ret = (gdNum(f, 'ret') ?? 3) / 100, wr = (gdNum(f, 'wr') ?? 3.5) / 100, area = gdNum(f, 'area') || 80;
  const annual = target * 12, capPort = annual / wr;
  const yrs = (goal) => { const mth = monthsTo(goal, have, save, ret); return mth == null ? 'mais de 100 anos' : mth === 0 ? 'já lá estás' : `${fmt.n(mth / 12, 1)} anos`; };
  // imóveis: renda líquida de custos e IRS, sem crédito (casa mediana do concelho × área)
  const per = (m) => { const o = invParams(m, { area, down: 100 }); if (!o) return null; const r = invest(o), y = r.rows[0]; const net = y.gross - y.imi - y.condo - y.maint - y.ins - y.irs; return net > 0 ? { net, cost: r.cash0, y: net / r.cash0 } : null; };
  const m = gdMuni(f), li = [];
  const tiles = [gdTile('Carteira diversificada', fmt.eur(capPort), `${fmt.eur(annual)}/ano a ${fmt.pct(wr, 1)} de levantamento · ${yrs(capPort)} a poupar ${fmt.eur(save)}/mês a ${fmt.pct(ret, 1)} acima da inflação`)];
  if (m) {
    const P = per(m);
    if (P) {
      const n = Math.ceil(annual / P.net), cap = n * P.cost;
      tiles.push(gdTile(`Casas para arrendar em ${m.name}`, `${n} × ${fmt.eur(P.cost)}`, `${fmt.eur(cap)} no total · cada uma rende ${fmt.eur(P.net / 12)}/mês líquidos (${fmt.pct(P.y, 1)}) · ${yrs(cap)}`));
      li.push(`Cada casa: ${fmt.n(area, 0)} m² à mediana de ${esc(m.name)} (${fmt.eur(m.price)}/m² e renda de ${fmt.eur2(m.rent)}/m²), comprada sem crédito, com IMT, Imposto do Selo, escritura, 1 mês vazio por ano, IMI, condomínio, seguro, manutenção e IRS sobre as rendas.`);
    } else li.push(`Sem preço ou renda publicados para ${esc(m.name)}.`);
  }
  const best = MUNIS.filter((x) => !gSmall(x)).map((x) => ({ x, P: per(x) })).filter((z) => z.P).sort((a, b) => b.P.y - a.P.y).slice(0, 5);
  if (best.length) li.push(`Onde é preciso menos capital (casas para arrendar, mercados com pelo menos ${G_SMALL} contratos de arrendamento por ano): ${best.map(({ x, P }) => `<a class="lnk" href="#c-${x.dico}">${esc(x.name)}</a> ${fmt.eur(Math.ceil(annual / P.net) * P.cost)} (${fmt.pct(P.y, 1)})`).join('; ')}.`);
  li.push(`Carteira diversificada: a "regra dos 4%" vem de estudos americanos para 30 anos de reforma; uso ${fmt.pct(wr, 1)} por prudência (horizontes mais longos e Europa). Em Portugal, os rendimentos de capitais e as mais-valias pagam 28% de IRS (ou englobados): o levantamento é bruto.`);
  li.push('Imóveis e carteira não são equivalentes: as casas dão trabalho (inquilinos, obras, vazios), concentram o risco numa zona e vendem-se devagar; a carteira oscila muito de ano para ano mas vende-se num dia. Muitos misturam as duas.');
  out.innerHTML = `<div class="stats">${tiles.join('')}</div><ul class="im-list">${li.map((x) => `<li>${x}</li>`).join('')}</ul><p class="muted">Tudo em euros de hoje: as rendas e a carteira acompanham a inflação no longo prazo (pressuposto). Não é aconselhamento financeiro.</p>`;
}

// guia: antes de assinar (Clason, Housel, Graham, Kiyosaki)
function gaRender() {
  const f = $('#ga-form'), out = $('#ga-out'), price = gdNum(f, 'price');
  if (!price) { out.innerHTML = '<p class="muted">Indica o preço da casa.</p>'; return; }
  const m = gdMuni(f), pr = f.par.value && PARBY[f.par.value] ? PARBY[f.par.value] : null, area = gdNum(f, 'area'), hpp = f.hpp.checked;
  const down = (gdNum(f, 'down') ?? (hpp ? 10 : 20)) / 100, rate = gdNum(f, 'rate') ?? affRateNow(), years = gdNum(f, 'years') || 30, income = gdNum(f, 'income');
  const loan = price * (1 - down), tax = buyTaxes(price, loan, hpp ? 'hpp' : 'sec', false, m ? islands(m.dico) : false);
  const pay = annuity(loan, rate, years), homeCosts = (price * ((m && m.imi_rate) ?? 0.003)) / 12 + 30 + (price * 0.01) / 12;
  const B = beforeSign({ savings: gdNum(f, 'savings') || 0, cashOut: price - loan + tax.total + 1000, other: gdNum(f, 'other') || 0, expenses: gdNum(f, 'expenses') || 0,
    pay, homeCosts, income, loan, rate, years, value: price });
  const ic = (good, warn) => (good ? '✓' : warn ? '⚠' : '✗');
  const li = [];
  li.push(B.left < 0 ? `✗ <b>Falta dinheiro</b>: a entrada (${fmt.eur(price - loan)}), o IMT e o Imposto do Selo (${fmt.eur(tax.total)}) e a escritura (~1000 €) somam ${fmt.eur(price - loan + tax.total + 1000)}, mais ${fmt.eur(-B.left)} do que a poupança.`
    : `${ic(B.emergencyMonths >= 6, B.emergencyMonths >= 3)} <b>Fundo de emergência</b>: depois da compra sobram ${fmt.eur(B.left)}, ${B.emergencyMonths == null ? '—' : `${fmt.n(B.emergencyMonths, 1)} meses`} de despesas, prestação e custos da casa (${fmt.eur(B.monthly)}/mês). A regra habitual é pelo menos 6 meses — "paga-te primeiro" (Clason) e "deixa margem para errar" (Housel).`);
  if (income) {
    li.push(`${ic(B.effort <= 0.35, B.effort <= 0.45)} <b>Prestação</b>: ${fmt.eur(pay)}/mês, ${fmt.pct(B.effort, 0)} do rendimento (${fmt.eur(loan)} a ${fmt.n(rate, 2)}% em ${years} anos). Até 35% é confortável; o Banco de Portugal não aprova acima de ${fmt.pct(BDP.dsti, 0)} com a taxa +${fmt.n(BDP.shock, 1)} p.p.`);
    li.push(`${ic(B.effortStress <= 0.45, B.effortStress <= 0.55)} <b>Se a Euribor subir 3 p.p.</b> (subiu ~4 p.p. em 2022): prestação de ${fmt.eur(B.payStress)}, ${fmt.pct(B.effortStress, 0)} do rendimento.`);
  }
  if (hpp) {
    const rentEq = m && area && m.rent != null ? m.rent * area : null;
    li.push(`ℹ <b>Ativo ou passivo</b> (Kiyosaki): a casa onde vives tira-te ${fmt.eur(B.ownCost)}/mês (prestação, IMI, condomínio, manutenção e seguros) — no fluxo de caixa é um passivo.${rentEq ? ` Mas substitui uma renda: arrendar uma igual em ${esc(m.name)} custaria ~${fmt.eur(rentEq)}/mês. ${B.ownCost <= rentEq ? 'Sai mais barato do que arrendar' : `Custa mais ${fmt.eur(B.ownCost - rentEq)}/mês do que arrendar`}, e parte da prestação é capital que fica teu.` : ' Com o concelho e a área, comparo com a renda de uma casa igual.'}`);
  }
  if (B.concentration != null) {
    const C = crisisScenario();
    li.push(`${ic(B.concentration <= 0.6, hpp)} <b>Concentração</b>: ${fmt.pct(B.concentration, 0)} do teu património líquido fica nesta casa, e estás exposto a ${fmt.n(B.exposure, 1)}× o teu património (a casa toda conta, não só a entrada).${C ? ` Uma queda como a de ${qpt(C.dd.peakQ)}–${qpt(C.dd.troughQ)} (−${fmt.n(C.drop * 100, 0)}%) levaria ${C.drop * B.exposure >= 1 ? 'todo o teu património líquido — e ficavas a dever mais do que tens' : `${fmt.pct(C.drop * B.exposure, 0)} do teu património líquido`}.` : ''} ${hpp ? 'Na primeira casa é normal; para investir, é muito risco num só sítio (Bogle: diversifica).' : 'Para um investimento, é muito risco num só sítio (Bogle: diversifica).'}`);
  }
  const safety = m && area ? safetyHtml(m, pr, price / area) : '<p class="muted">Indica o concelho e a área para ver a margem de segurança face às referências da zona.</p>';
  out.innerHTML = `<ul class="im-list">${li.map((x) => `<li>${x}</li>`).join('')}</ul>${safety}<p class="muted">Impostos de ${TAX_YEAR} (${hpp ? 'habitação própria e permanente' : 'segunda habitação ou investimento'}, sem isenções de jovem — vê o guia "Primeira casa até aos 35"); custos da casa estimados em IMI do concelho + 30 €/mês de condomínio + 1%/ano de manutenção e seguros. Não é aconselhamento financeiro.</p>`;
}

// guia: amortizar o crédito ou investir (Housel, Bogle; regras de 2026)
const FEE_RATE = { var: 0.005, fix: 0.02, free: 0 };
function gmRender() {
  const f = $('#gm-form'), out = $('#gm-out');
  const bal = gdNum(f, 'bal'), rate = gdNum(f, 'rate'), left = gdNum(f, 'left'), amount = gdNum(f, 'amount');
  if (!bal || rate == null || !left || !amount) { out.innerHTML = '<p class="muted">Indica o crédito em dívida, a taxa, os anos que faltam e quanto queres amortizar.</p>'; return; }
  const type = f.type.value, mode = f.mode.value, alt = (gdNum(f, 'alt') ?? 3) / 100;
  const A = amortPlan({ balance: bal, rate, years: left, amount: Math.min(amount, bal), mode, feeRate: FEE_RATE[type] });
  const altNet = alt * (1 - CAPITAL_TAX), beG = A.breakEvenGross;
  const tiles = [gdTile('Juros que poupas', fmt.eur(A.net), `${fmt.eur(A.saved)} de juros − ${fmt.eur(A.fee)} de comissão${A.fee ? ' (com 4% de Imposto do Selo)' : ''}`),
    mode === 'term' ? gdTile('Prazo', `−${fmt.n((A.months0 - A.months1) / 12, 1)} anos`, `acabas de pagar ${fmt.n(A.months0 - A.months1, 0)} meses mais cedo; prestação igual (${fmt.eur(A.pay0)})`)
      : gdTile('Prestação', `${fmt.eur(A.pay1)}/mês`, `menos ${fmt.eur(A.pay0 - A.pay1)} por mês; o prazo fica igual`),
    gdTile('Amortizar rende', `${fmt.pct(rate / 100, 2)}/ano`, 'garantido e sem imposto (é juro que deixas de pagar)'),
    gdTile('Investir teria de render', `${fmt.pct(beG, 2)}/ano`, `antes do IRS de ${fmt.pct(CAPITAL_TAX, 0)}, para empatar; a alternativa que indicaste (${fmt.pct(alt, 1)}) dá ~${fmt.pct(altNet, 2)} depois de impostos`)];
  const li = [];
  li.push(alt > beG ? `Com estes números, investir rende mais (${fmt.pct(alt, 1)} contra ${fmt.pct(beG, 2)} necessários) — mas é um retorno esperado, com risco, e amortizar é certo. A diferença por ano é de ~${fmt.eur(amount * (altNet - rate / 100))} sobre ${fmt.eur(amount)}.`
    : `Amortizar ganha: a alternativa teria de render mais de ${fmt.pct(beG, 2)} por ano, antes de impostos, para compensar — e com risco. Uma taxa de crédito de ${fmt.n(rate, 2)}% sem risco é difícil de bater.`);
  li.push(mode === 'term' ? 'Reduzir o prazo poupa mais juros; reduzir a prestação poupa menos, mas baixa o esforço todos os meses e dá folga se o rendimento cair ou a Euribor subir.'
    : `Reduzir a prestação poupa menos juros do que reduzir o prazo (com prazo, pouparias mais), mas baixa o esforço todos os meses e dá folga se o rendimento cair ou a Euribor subir.`);
  const lc = gdNum(f, 'left_cash'), exp = gdNum(f, 'expenses');
  if (lc != null && exp) li.push(`${lc / exp >= 6 ? '✓' : '⚠'} Depois de amortizar ficas com ${fmt.n(lc / exp, 1)} meses de despesas de reserva. Dinheiro amortizado não se recupera: guarda pelo menos 6 meses antes (Housel: margem para errar).`);
  else li.push('Dinheiro amortizado não se recupera: antes, guarda um fundo de emergência de pelo menos 6 meses de despesas (Housel: margem para errar).');
  li.push(`Comissão de reembolso antecipado em ${TAX_YEAR}: até 0,5% do valor amortizado em taxa variável e até 2% em taxa fixa (ou mista, no período fixo), mais 4% de Imposto do Selo sobre a comissão; isenta em caso de morte, desemprego ou deslocação profissional. A isenção temporária na taxa variável acabou em 2025; o fim da comissão na taxa variável foi aprovado na generalidade no Parlamento em setembro de 2026, mas ainda não é lei. Alguns bancos cobram menos: vê o teu contrato e avisa o banco com 7 dias úteis.`);
  li.push('PPR: as entregas deduzem 20% no IRS (até 400 € até aos 35 anos, 350 € dos 35 aos 50, 300 € depois, dentro do limite global de deduções). Para a casa, sem penalização só para pagar prestações e passados 5 anos de cada entrega — o regime excecional que deixava amortizar acabou em 2024.');
  out.innerHTML = `<div class="stats">${tiles.join('')}</div><ul class="im-list">${li.map((x) => `<li>${x}</li>`).join('')}</ul><p class="muted">Juros calculados mês a mês com a taxa que indicaste até ao fim do crédito (numa taxa variável, a poupança real depende da Euribor). Não é aconselhamento financeiro; confirma as condições com o banco.</p>`;
}

// guia: comprar já ou esperar (Buffett; Kahneman sobre prever o momento)
function gwRender() {
  const f = $('#gw-form'), out = $('#gw-out'), m = gdMuni(f), area = gdNum(f, 'area') || 80;
  const price = gdNum(f, 'price') || (m && m.price != null ? m.price * area : null);
  if (!price) { out.innerHTML = '<p class="muted">Indica um concelho (e a área) ou o preço da casa.</p>'; return; }
  const savings = gdNum(f, 'savings') || 0, rent = gdNum(f, 'rent'), save = gdNum(f, 'save') || 0, years = +f.years.value || 2;
  if (rent == null) { out.innerHTML = '<p class="muted">Indica a renda que pagas hoje (esperar quer dizer continuar a pagá-la).</p>'; return; }
  const rate = gdNum(f, 'rate') ?? affRateNow(), young = f.young.checked, ra = m ? islands(m.dico) : false;
  const sc = [];
  const C = crisisScenario();
  if (C) { const yrs = (qIdx(C.dd.troughQ) - qIdx(C.dd.peakQ)) / 4; sc.push([`Queda como ${qpt(C.dd.peakQ)}–${qpt(C.dd.troughQ)}`, (1 - C.drop) ** (1 / yrs) - 1]); }
  sc.push(['Preços parados', 0]);
  if (m && m.fc_price && m.price && m.fc_period && META.latest_price_period) {
    const h = (qIdx(m.fc_period) - qIdx(META.latest_price_period)) / 4;
    if (h > 0) {
      if (m.fc_lo80) sc.push(['Previsão do painel, baixa (80%)', (m.fc_lo80 / m.price) ** (1 / h) - 1]);
      sc.push(['Previsão do painel, central', (m.fc_price / m.price) ** (1 / h) - 1]);
      if (m.fc_hi80) sc.push(['Previsão do painel, alta (80%)', (m.fc_hi80 / m.price) ** (1 / h) - 1]);
    }
  }
  const base = { price, years, savings, budget: rent + save, rent, rate, loanYears: young ? BDP.years.young : 30, down: 1 - BDP.ltv.hpp,
    use: 'hpp', young, ra, ownCost: OWN_COST, alt: 0.02 };
  const R = sc.map(([label, g]) => ({ label, g, r: waitOrBuy({ ...base, growth: g }) }));
  const r0 = R[0].r;
  const rows = R.map(({ label, g, r }) => `<tr><td>${esc(label)}</td><td>${fmt.spct(g, 1)}/ano</td><td>${fmt.eur(r.priceLater)}</td><td>${fmt.eur(r.cashWait)}${r.canLater ? '' : ' <span class="muted">(não chega)</span>'}</td><td class="${r.diff > 0 ? 'g-best' : ''}">${r.diff >= 0 ? `comprar já: +${fmt.eur(r.diff)}` : `esperar: +${fmt.eur(-r.diff)}`}</td></tr>`).join('');
  const li = [];
  li.push(r0.canNow ? `Hoje: ${fmt.eur(price)}, precisas de ${fmt.eur(r0.cash0)} à cabeça (entrada de ${fmt.pct(base.down, 0)}, impostos${young ? ' com IMT jovem' : ''} e escritura) e a prestação seria ${fmt.eur(r0.pay0)}/mês.`
    : `Hoje não chegas: precisas de ${fmt.eur(r0.cash0)} à cabeça e tens ${fmt.eur(savings)}. Esperar é, para já, a única opção — a tabela mostra se ao fim de ${years} ${years === 1 ? 'ano' : 'anos'} chegas lá.`);
  li.push(`Esperando ${years} ${years === 1 ? 'ano' : 'anos'}, pagas ${fmt.eur(r0.rentPaid)} de renda e juntas ${fmt.eur(save * 12 * years)}; comprando já, esse orçamento (${fmt.eur(base.budget)}/mês) paga a prestação, o IMI e a manutenção, e uma parte da prestação é capital que fica teu.`);
  const flip = R.find((x) => x.r.diff > 0);
  li.push(flip ? `Comprar já compensa a partir do cenário "${flip.label}" (${fmt.spct(flip.g, 1)}/ano). ${R.every((x) => x.r.diff > 0) ? 'Compensa em todos os cenários, incluindo a queda — por causa da renda que deixas de pagar.' : 'Nos cenários abaixo disso, esperar deixa mais património.'}` : 'Esperar deixa mais património em todos os cenários: a renda é baixa face ao custo de ser dono, ou os preços estão a cair.');
  if (m && m.fc_mae != null) li.push(`Ninguém acerta o momento (Buffett: "tempo no mercado" vale mais do que acertar no momento). A previsão a 12 meses do painel errou em média ±${fmt.pct(m.fc_mae, 0)} no teste com dados passados; e quem tem a certeza do que os preços vão fazer está a sofrer de excesso de confiança (Kahneman).`);
  if (young) li.push('Se fizeres 36 anos durante a espera, perdes a isenção do IMT e do Imposto do Selo e o prazo de 40 anos (passa a 35).');
  out.innerHTML = `<div class="table-wrap"><table class="ol-table g-table"><thead><tr><th>Cenário de preços</th><th>Ritmo</th><th>Preço daqui a ${years} ${years === 1 ? 'ano' : 'anos'}</th><th>Dinheiro que terás</th><th>Património no fim: quem fica à frente</th></tr></thead><tbody>${rows}</tbody></table></div>
    <ul class="im-list">${li.map((x) => `<li>${x}</li>`).join('')}</ul><p class="muted">Mesma taxa de crédito (${fmt.n(rate, 2)}%) nos dois casos; a poupança rende 2%/ano; custos de dono ${fmt.pct(OWN_COST, 1)} do preço por ano; os cenários de previsão repetem o ritmo previsto até ${m && m.fc_period ? qpt(m.fc_period) : '—'} durante toda a espera. Não é aconselhamento financeiro.</p>`;
}

// Perspetivas: termómetro do ciclo (Howard Marks, Ray Dalio)
function olThermo() {
  const NC = (NAT && NAT.components) || {}, clamp = (x) => Math.max(-1, Math.min(1, x)), S = [];
  if (NC.hpi_trend_dev) S.push(['Preços face à tendência de longo prazo', clamp(NC.hpi_trend_dev.z / 2), `${fmt.n(NC.hpi_trend_dev.value, 1)} desvios-padrão acima`]);
  if (NC.hpi_yoy) S.push(['Subida dos preços num ano', clamp(NC.hpi_yoy.z / 2), `${fmt.spct(NC.hpi_yoy.value, 1)} (índice nacional)`]);
  const A = OL && OL.afford_hist;
  if (A && A.last && A.effort_wage_min && A.effort_wage_max && A.last.effort_wage != null) {
    const lo = A.effort_wage_min.value, hi = A.effort_wage_max.value;
    S.push(['Esforço de compra face à história', clamp(hi > lo ? (2 * (A.last.effort_wage - lo)) / (hi - lo) - 1 : 0), `${fmt.pct(A.last.effort_wage, 0)} do salário médio (mínimo ${fmt.pct(lo, 0)} em ${qpt(A.effort_wage_min.period)}, máximo ${fmt.pct(hi, 0)} em ${qpt(A.effort_wage_max.period)})`]);
  }
  if (OL && OL.credit && OL.credit.change != null) S.push(['Crédito à habitação novo', clamp(OL.credit.change / 0.2), `${fmt.spct(OL.credit.change, 0)} em 12 meses (até ${esc(OL.credit.until)})`]);
  const nat = OL && OL.cycle && OL.cycle.national, last = nat && nat[nat.length - 1];
  if (last) S.push(['Preços e compras (ciclo preço-volume)', clamp(0.6 * clamp(last[1] / 0.15) + 0.4 * clamp(last[2] / 0.2)), `preços ${fmt.spct(last[1], 0)} e compras ${fmt.spct(last[2], 0)} num ano (${qpt(last[0])})`]);
  if (NC.credit_gap) S.push(['Crédito face ao PIB (BIS)', clamp(NC.credit_gap.z / 2), `${NC.credit_gap.value >= 0 ? '+' : '−'}${fmt.n(Math.abs(NC.credit_gap.value), 1)} p.p. face à tendência${NC.credit_gap.value < 0 ? ' — sem excesso de crédito, ao contrário de 2008' : ''}`]);
  if (S.length < 3) return '';
  const avg = S.reduce((a, x) => a + x[1], 0) / S.length;
  const zone = avg < -0.75 ? 'Pânico' : avg < -0.25 ? 'Medo' : avg <= 0.25 ? 'Neutro' : avg <= 0.75 ? 'Otimismo' : 'Euforia';
  const hot = S.filter((x) => x[1] > 0.5).map((x) => x[0].toLowerCase()), credOk = NC.credit_gap && NC.credit_gap.value < 0;
  const pos = (x) => `${((x + 1) / 2) * 100}%`;
  return `<h3>Termómetro do ciclo</h3>
    <p class="muted">Howard Marks: o mercado oscila como um pêndulo entre o pânico e a euforia, e raramente fica no meio; o risco é maior quando ninguém o vê. Seis sinais que o painel mede, cada um colocado entre os dois extremos face à sua própria história:</p>
    <div class="thermo"><div class="thermo-bar"><i style="left:${pos(avg)}"></i></div><div class="thermo-lab"><span>Pânico</span><span>Medo</span><span>Neutro</span><span>Otimismo</span><span>Euforia</span></div></div>
    <p><b>Agora: ${zone}</b> (média dos sinais: ${fmt.n(avg, 2)}, de −1 a +1).${hot.length ? ` Mais perto da euforia: ${hot.join(', ')}.` : ''}${credOk && hot.length ? ' Mas o crédito face ao PIB está abaixo da tendência: os preços sobem sem um excesso de crédito como o de 2008, o que torna uma queda forçada menos provável — não impossível.' : ''}</p>
    <ul class="ol-list">${S.map(([l, x, t]) => `<li><span>${esc(l)}<br><span class="muted">${t}</span></span><span class="thermo-mini"><i style="left:${pos(x)}"></i></span></li>`).join('')}</ul>
    <p class="muted">Não é um modelo testado nem diz quando o ciclo vira: é um resumo do que os sinais mostram hoje. O score nacional, que junta quatro destes sinais, foi testado com dados passados de vários países — vê o separador Método.</p>`;
}

// valorização: quanto já valorizou, quanto pesa no lucro e cenários
function grAppreciationHtml(o, P, f, price, valueIn, horizon, irrOf, irrLbl) {
  const m = gdMuni(f), last = P.rows[P.rows.length - 1], now = o.startYear;
  const hist = m && m.price_growth_5y != null ? (1 + m.price_growth_5y) ** (1 / 5) - 1 : null;
  const out = [];
  // 1) quanto já valorizou (se já tens a casa)
  const by = gdNum(f, 'buyyear');
  if (price && valueIn && valueIn !== price) {
    const yrs = by && by < now ? now - by : null, ann = yrs ? (valueIn / price) ** (1 / yrs) - 1 : null;
    out.push(`<p><b>Já valorizou:</b> compraste por ${fmt.eur(price)}${by ? ` em ${by}` : ''} e vale hoje ${fmt.eur(valueIn)}: ${valueIn >= price ? '+' : '−'}${fmt.eur(Math.abs(valueIn - price))} (${fmt.spct(valueIn / price - 1, 0)}${ann != null ? `, ${fmt.spct(ann, 1)} por ano` : ''}).${hist != null ? ` Em ${esc(m.name)}, a mediana dos preços subiu ${fmt.spct(hist, 1)} por ano nos últimos 5 anos${m.tr5_price_real != null ? ` (${fmt.spct(m.tr5_price_real, 1)} acima da inflação)` : ''}.` : ''} É ganho no papel até venderes.</p>`);
  }
  // 2) de onde vem o lucro em `horizon` anos (vendendo no fim)
  const pp = P.parts, rows = [
    [`Rendas líquidas (depois de custos, IRS, juros${P.feeTotal ? ' e comissões' : ''} do crédito)`, pp.rents],
    [`Valorização daqui para a frente (${fmt.spct(o.priceGrowth, 1)}/ano: de ${fmt.eur(o.value)} para ${fmt.eur(last.value)})`, pp.appreciation],
    [price && valueIn && valueIn !== price ? 'Valorização já ganha menos custos de compra (valor de hoje − crédito − dinheiro investido)' : 'Custos de compra: impostos, escritura e obras (valor de hoje − crédito − dinheiro investido)', pp.start],
    [`Custos de venda e mais-valias no fim`, pp.sale],
  ];
  const mx = Math.max(...rows.map((x) => Math.abs(x[1])), 1), pos = rows.filter((x) => x[1] > 0).reduce((a, x) => a + x[1], 0);
  const sh = (v) => (pos > 0 && v > 0 ? ` <span class="muted">(${fmt.pct(v / pos, 0)} dos ganhos)</span>` : '');
  out.push(`<h3>De onde vem o lucro em ${horizon} anos</h3><p class="muted">Vendendo no fim de ${now + horizon - 1}. A renda e a valorização são as duas partes da rentabilidade de um imóvel; aqui vês quanto vale cada uma.</p>
    <div class="table-wrap"><table class="ol-table g-table"><tbody>${rows.map(([l, v]) => `<tr><td>${l}</td><td>${v >= 0 ? '+' : '−'}${fmt.eur(Math.abs(v))}${sh(v)}</td><td style="width:35%"><div class="why-bar"><i style="width:${(Math.abs(v) / mx * 100).toFixed(0)}%;background:${v >= 0 ? 'var(--green)' : 'var(--amber)'}"></i></div></td></tr>`).join('')}
    <tr class="g-best"><td>Lucro total (o que recebes − o que puseste)</td><td>${P.profit >= 0 ? '+' : '−'}${fmt.eur(Math.abs(P.profit))}</td><td></td></tr></tbody></table></div>${P.extraTotal ? `<p class="muted">A amortização extra (${fmt.eur(P.extraTotal)}) não aparece como ganho: é dinheiro teu que passa do bolso para a casa (deves menos ao banco). O ganho é o juro que deixas de pagar, já contado nas rendas líquidas.</p>` : ''}`);
  // 3) quanto da TIR vem da valorização
  const flat = paybackPlan({ ...o, priceGrowth: 0 }), iP = irrOf(P), iF = irrOf(flat);
  if (iP != null && iF != null) out.push(`<p>Rentabilidade anual (TIR) ${irrLbl}: <b>${fmt.spct(iP, 1)}</b>. Sem valorização daqui para a frente (casa a valer o mesmo que hoje), seria ${fmt.spct(iF, 1)}: a valorização de ${fmt.spct(o.priceGrowth, 1)}/ano acrescenta ${fmt.n((iP - iF) * 100, 1)} p.p. ${pp.appreciation > pp.rents ? 'Neste investimento, a valorização pesa mais do que a renda: o resultado depende sobretudo de os preços subirem — se pararem, o negócio é outro.' : 'Neste investimento, a renda pesa mais do que a valorização: o resultado depende menos de os preços subirem.'}</p>`);
  else if (iF == null && iP != null) out.push(`<p>Rentabilidade anual (TIR) ${irrLbl}: <b>${fmt.spct(iP, 1)}</b>. Sem valorização, o investimento não chegava a recuperar o dinheiro investido: depende inteiramente de os preços subirem.</p>`);
  // 4) cenários de valorização
  const sc = [[-0.02, 'Preços a descer 2%/ano'], [0, 'Preços parados'], [0.02, 'Como a inflação (2%/ano)'], [0.04, 'Subida de 4%/ano']];
  if (hist != null) sc.push([hist, `Como nos últimos 5 anos em ${m.name}`]);
  if (!sc.some((x) => Math.abs(x[0] - o.priceGrowth) < 1e-9)) sc.push([o.priceGrowth, 'O teu pressuposto']);
  sc.sort((a, b) => a[0] - b[0]);
  const trs = sc.map(([g, l]) => { const Q = paybackPlan({ ...o, priceGrowth: g }), L = Q.rows[Q.rows.length - 1];
    return `<tr${Math.abs(g - o.priceGrowth) < 1e-9 ? ' class="g-best"' : ''}><td>${esc(l)}</td><td>${fmt.spct(g, 1)}/ano</td><td>${fmt.eur(L.value)}</td><td>${Q.profit >= 0 ? '+' : '−'}${fmt.eur(Math.abs(Q.profit))}</td><td>${irrOf(Q) == null ? '—' : fmt.spct(irrOf(Q), 1)}</td><td>${Q.paybackSale == null ? 'não' : Q.paybackSale === 0 ? 'já recuperaste' : `${now + Math.ceil(Q.paybackSale) - 1}`}</td></tr>`; }).join('');
  out.push(`<h3>Cenários de valorização</h3><div class="table-wrap"><table class="ol-table g-table"><thead><tr><th>Cenário</th><th>Valorização</th><th>Valor em ${now + horizon - 1}</th><th>Lucro total</th><th>TIR ${irrLbl}</th><th>Recuperas, se vendesses, em</th></tr></thead><tbody>${trs}</tbody></table></div>
    <p class="muted">${hist != null ? `Os últimos 5 anos foram excecionais em quase todo o país: repetir esse ritmo durante ${horizon} anos é improvável. ` : ''}Ninguém sabe a valorização futura: vê como o lucro muda entre cenários, em vez de escolher um.</p>`);
  return out.join('');
}

// guia: recuperar o investimento (payback) — renda vs dinheiro investido, ano a ano
const yrsTxt = (x) => (x == null ? null : x < 1 ? `${fmt.n(x * 12, 0)} meses` : `${fmt.n(x, 1)} anos`);
function grRender() {
  const f = $('#gr-form'), out = $('#gr-out');
  const price = gdNum(f, 'price'), rent = gdNum(f, 'rent'), invIn = gdNum(f, 'invested');
  if (!rent || (!price && !invIn)) { out.innerHTML = '<p class="muted">Indica a renda e o preço da casa (ou o dinheiro que já investiste).</p>'; return; }
  const down = (gdNum(f, 'down') ?? 20) / 100, works = gdNum(f, 'works') || 0;
  const loan = gdNum(f, 'loanbal') ?? (price ? price * (1 - down) : 0);
  const tax = price ? buyTaxes(price, loan, 'sec', false, false) : null;
  const invested = invIn ?? (price - loan + tax.total + 1000 + works);
  const rate = gdNum(f, 'rate') ?? affRateNow(), years = gdNum(f, 'years') || 30, horizon = Math.round(gdNum(f, 'horizon') || 25);
  const valueIn = gdNum(f, 'value') || price || null, value = valueIn || 0, num = (k, d) => gdNum(f, k) ?? d, sale = valueIn != null;
  const o = { invested, rent, vacancy: num('vac', 1), condo: num('condo', 30), ins: num('ins', 150), imi: num('imi', (valueIn || invested + loan) * 0.003), maint: num('maint', 5) / 100,
    rentGrowth: num('rg', (RENT_COEF.value - 1) * 100) / 100, priceGrowth: num('pg', 2) / 100, contractYears: num('cy', 1), startYear: new Date().getFullYear(),
    loan, rate, years, value, sellCost: num('sell', 5) / 100, costBasis: price ? price + (tax ? tax.total : 0) + 1000 + works : null,
    marginal: num('marg', 35) / 100, alt: num('alt', 3) / 100, horizon, received: gdNum(f, 'received') || 0,
    extra: loan > 0 ? gdNum(f, 'extra') || 0 : 0, extraMode: f.xmode.value, feeRate: num('fee', 0.5) / 100 };
  const P = paybackPlan(o), y1 = P.rows[0], extra = o.extra, eqOn = loan > 0 && f.eq.value !== 'no';
  const P0 = extra ? paybackPlan({ ...o, extra: 0 }) : P, lastYear = o.startYear + horizon - 1;
  const at = (x) => (x == null ? null : x === 0 ? 'já recuperaste' : `${yrsTxt(x)} (${o.startYear + Math.ceil(x) - 1})`);
  const endY = (x) => (x == null ? null : o.startYear + Math.ceil(x - 1e-9) - 1);
  const loanEnd = P.paidOff != null ? `${endY(P.paidOff)}` : extra ? `depois de ${lastYear}` : `${o.startYear + Math.round(years) - 1}`;
  const extraTxt = extra ? ` (a prestação e os ${fmt.eur(extra)}/mês que abates por tua conta)` : '';
  const rec = (x) => (x == null ? `não recuperas em ${horizon} anos` : x === 0 ? 'já recuperaste' : `recuperas em ${at(x)}`);
  const vs = (a, b) => (a == null && b == null ? `${rec(a)}, com ou sem ela` : `${rec(a)} (sem ela: ${b == null ? `não recuperavas em ${horizon} anos` : b === 0 ? 'já tinhas recuperado' : at(b)})`);
  // TIR desde a compra: o investimento no ano da compra e as rendas já recebidas repartidas pelos anos até hoje
  const by = gdNum(f, 'buyyear'), n0 = by && by < o.startYear ? o.startYear - by : 0;
  const irrOf = (Q) => (n0 && sale ? irr([-invested, ...Array.from({ length: n0 }, () => (o.received || 0) / n0), ...Q.rows.map((x, i) => x.cf + (i === Q.rows.length - 1 ? x.saleNet : 0))]) : Q.irr);
  const irrSince = n0 && sale ? irrOf(P) : null, irrLbl = irrSince != null ? `desde a compra (${by})` : `em ${horizon} anos`;
  const tiles = [
    gdTile('Dinheiro investido', fmt.eur(invested), `${invIn != null ? 'o que indicaste' : `entrada ${fmt.eur(price - loan)} + IMT e Imposto do Selo ${fmt.eur(tax.total)} + escritura ~1000 €${works ? ` + obras ${fmt.eur(works)}` : ''}`}${o.received ? ` · já recebeste ${fmt.eur(o.received)} de rendas líquidas` : ''}${extra ? ` · mais ${fmt.eur(extra)}/mês abatidos ao crédito: ${fmt.eur(P.extraTotal)} até ${P.paidOff != null ? endY(P.paidOff) : lastYear}` : ''}`),
    ...(() => {
      const cash = gdTile(eqOn ? 'Só com as rendas' : 'Recuperas só com as rendas em', at(P.paybackCash) ?? `não, em ${horizon} anos`, `o dinheiro que volta ao bolso; fluxo de caixa no 1.º ano: ${y1.cf >= 0 ? '+' : '−'}${fmt.eur(Math.abs(y1.cf / 12))}/mês${loan > 0 ? ` (depois da prestação de ${fmt.eur(P.pay)}${extra ? ` e de ${fmt.eur(extra)} de amortização extra` : ''})` : ''}`);
      if (!(loan > 0)) return [cash];
      const eq = gdTile(eqOn ? 'Recuperas (rendas + capital do crédito) em' : 'Contando o capital que amortizas', at(P.paybackEquity) ?? `não, em ${horizon} anos`,
        eqOn ? `contas como teu o capital que pagas ao crédito${extraTxt}: fica na casa` : `se contasses como teu o capital que pagas ao crédito${extraTxt}: fica na casa`);
      return eqOn ? [eq, cash] : [cash, eq];
    })(),
    ...(extra ? [(() => {
      const r5 = P.rows[Math.min(4, P.rows.length - 1)], saved = P0.interestTotal - P.interestTotal;
      const head = o.extraMode === 'pay' && r5.balance > 0 ? `prestação de ${fmt.eur(r5.pay)} em ${r5.year}` : `crédito pago em ${loanEnd}`;
      const sub = o.extraMode === 'pay' && r5.balance > 0 ? `começa em ${fmt.eur(P.pay)}` : `sem a amortização extra: ${P0.paidOff != null ? endY(P0.paidOff) : `depois de ${lastYear}`}`;
      return gdTile(`Amortização extra de ${fmt.eur(extra)}/mês`, head, `${sub} · poupas ${fmt.eur(saved)} de juros até ${lastYear}${P.feeTotal ? `, menos ${fmt.eur(P.feeTotal)} de comissões` : ''}`);
    })()] : []),
    ...(sale ? [gdTile('Se vendesses', at(P.paybackSale) ?? `não, em ${horizon} anos`, `a partir daí, vender devolvia mais do que puseste (valorização de ${fmt.spct(o.priceGrowth, 1)}/ano, custos de venda, crédito${o.costBasis != null ? ' e mais-valias' : ''})`)] : []),
    gdTile('Payback simples', P.simple == null ? '—' : yrsTxt(P.simple), 'dinheiro investido ÷ renda líquida do 1.º ano (sem crédito, sem subidas): a regra rápida'),
    ...(irrSince != null ? [gdTile(`TIR desde a compra (${by})`, fmt.spct(irrSince, 1), `rendimento anual do dinheiro investido em ${by}, com as rendas já recebidas e a venda em ${o.startYear + horizon - 1}`)] : []),
    ...(sale ? [gdTile(`Em ${horizon} anos`, irrSince != null ? fmt.eur(P.endWealth) : P.irr == null ? (o.received ? 'já recuperado' : '—') : `TIR ${fmt.spct(P.irr, 1)}`, `vendendo no fim: ${fmt.eur(P.endWealth)} recebidos ao todo, contra ${fmt.eur(P.endAlt)} se os ${fmt.eur(invested)}${extra ? ` e os ${fmt.eur(extra)}/mês` : ''} rendessem ${fmt.pct(o.alt, 1)}/ano`)]
      : [gdTile(`Em ${horizon} anos`, `${fmt.eur(P.rows[P.rows.length - 1].cumCash + invested + P.extraTotal + P.feeTotal)}`, `recebidos das rendas, contra ${fmt.eur(P.endAlt)} se os ${fmt.eur(invested)}${extra ? ` e os ${fmt.eur(extra)}/mês` : ''} rendessem ${fmt.pct(o.alt, 1)}/ano; indica o valor da casa para contar a venda`)]),
  ];
  const L = (k) => P.rows.map((x) => [String(x.year), Math.round(x[k])]);
  const tbl = `<details><summary class="muted">Ano a ano</summary><div class="table-wrap"><table class="ol-table"><thead><tr><th>Ano</th><th>Renda/mês</th><th>Rendas</th><th>Custos</th><th>IRS</th>${loan > 0 ? `<th>Juros</th><th>Capital amortizado${extra ? ' (com o extra)' : ''}</th>` : ''}<th>Fluxo</th><th>Só rendas − investido</th>${loan > 0 ? '<th>Com o capital − investido</th><th>Crédito em dívida</th>' : ''}${sale ? '<th>Se vendesses</th>' : ''}</tr></thead><tbody>${P.rows.map((x) => `<tr><td>${x.year}</td><td>${fmt.eur(x.rentM)}</td><td>${fmt.eur(x.gross)}</td><td>${fmt.eur(x.costs)}</td><td>${fmt.eur(x.irs)} (${fmt.pct(x.irsRate, 0)})</td>${loan > 0 ? `<td>${fmt.eur(x.interest + x.fee)}</td><td>${fmt.eur(x.principal + x.extra)}</td>` : ''}<td>${x.cf >= 0 ? '+' : '−'}${fmt.eur(Math.abs(x.cf))}</td><td>${x.cumCash >= 0 ? '+' : '−'}${fmt.eur(Math.abs(x.cumCash))}</td>${loan > 0 ? `<td>${x.cumEquity >= 0 ? '+' : '−'}${fmt.eur(Math.abs(x.cumEquity))}</td><td>${fmt.eur(x.balance)}</td>` : ''}${sale ? `<td>${x.ifSold >= 0 ? '+' : '−'}${fmt.eur(Math.abs(x.ifSold))}</td>` : ''}</tr>`).join('')}</tbody></table></div></details>`;
  const li = [];
  if (P.paybackCash == null) li.push(y1.cf < 0 ? `Só com as rendas não recuperas o dinheiro em ${horizon} anos: no início, a renda não chega para a prestação${extra ? ', a amortização extra' : ''} e os custos (${fmt.eur(Math.abs(y1.cf / 12))}/mês a pôr do teu bolso). O investimento só compensa pela valorização e pelo capital que amortizas.` : `Só com as rendas não recuperas o dinheiro em ${horizon} anos: o fluxo de caixa é pequeno face ao que investiste.`);
  else if (P.paybackCash === 0) li.push(`As rendas líquidas que já recebeste (${fmt.eur(o.received)}) já cobrem os ${fmt.eur(invested)} que investiste: daqui para a frente, o que a casa render é lucro.`);
  else li.push(`As rendas, depois de ${['custos', 'IRS', ...(loan > 0 ? ['prestação'] : []), ...(extra ? ['amortização extra'] : [])].join(', ').replace(/, ([^,]+)$/, ' e $1')}, devolvem os ${fmt.eur(invested)} que investiste em ${yrsTxt(P.paybackCash)}.${loan > 0 && P.paybackEquity != null && P.paybackEquity < P.paybackCash ? ` Contando também o capital do crédito que vais amortizando, em ${yrsTxt(P.paybackEquity)}.` : ''}`);
  if (loan > 0) li.push(eqOn
    ? `Contas como recuperado o capital que pagas ao crédito${extraTxt}: é dinheiro teu, guardado na casa (deves menos ao banco), mas só o tens na mão se venderes ou refinanciares. Só com o dinheiro que volta ao bolso, ${rec(P.paybackCash)}. Se preferires não contar o capital, muda a opção no formulário.`
    : `Contas só o dinheiro que volta ao bolso. O capital que pagas ao crédito${extraTxt} também é teu: fica na casa e recebe-lo ao vender, no crédito que deixas de dever. Contando-o, ${rec(P.paybackEquity)}.`);
  if (extra) {
    const i1 = irrOf(P), i0 = irrOf(P0), dIrr = i1 != null && i0 != null ? i1 - i0 : null;
    li.push(`Os ${fmt.eur(extra)}/mês que abates ao crédito saem do teu bolso: só com as rendas, ${vs(P.paybackCash, P0.paybackCash)}. Mas ficam na casa: contando o capital, ${vs(P.paybackEquity, P0.paybackEquity)}. Cada euro abatido rende a taxa do crédito (${fmt.n(rate, 2)}%), garantida e sem imposto${P.feeTotal ? `, menos a comissão de ${fmt.n(o.feeRate * 100, 1)}% + Imposto do Selo (${fmt.eur(P.feeTotal)} ao todo; até 0,5% em taxa variável, 2% em fixa)` : ''}.${dIrr != null && sale ? ` TIR ${irrLbl}: ${fmt.spct(i1, 1)} com a amortização extra, ${fmt.spct(i0, 1)} sem${Math.abs(dIrr) < 0.0005 ? '.' : dIrr < 0 ? ': desce porque o imóvel com crédito rende mais do que a taxa do crédito, e o dinheiro abatido passa a render só essa taxa. Em troca, deves menos e ficas menos exposto a subidas da Euribor.' : ': sobe porque o crédito custa mais do que o imóvel rende.'}` : ''} Para comparar com investir esse dinheiro, vê o guia «Amortizar ou investir».`);
  }
  if (loan > 0) li.push(`O crédito de ${fmt.eur(loan)} a ${fmt.n(rate, 2)}% em ${years} anos custa ${fmt.eur(P.pay)}/mês; no 1.º ano, ${fmt.eur(y1.interest)} são juros (custo) e ${fmt.eur(y1.principal)} capital (fica teu). Quando o crédito acabar, em ${loanEnd}, a renda fica quase toda para ti.`);
  li.push('O payback não conta o valor do dinheiro no tempo: 10 000 € daqui a 15 anos valem menos do que hoje. A TIR conta: é o rendimento anual do dinheiro que puseste, com a venda no fim.');
  li.push(`IRS sobre as rendas: ${fmt.pct(irsRentRate(rent, o.contractYears, o.startYear), 0)} em ${o.startYear} (10% para rendas até 2300 €/mês até 2029; depois 25%, ou menos com contratos longos). Custos: IMI ${fmt.eur(o.imi)}/ano, condomínio, seguro, manutenção de ${fmt.pct(o.maint, 0)} da renda e ${fmt.n(o.vacancy, 0)} mês vazio por ano.`);
  const valHtml = sale ? grAppreciationHtml(o, P, f, price, valueIn, horizon, irrOf, irrLbl) : '<p class="muted">Indica o preço de compra ou o valor da casa para veres a valorização e de onde vem o lucro.</p>';
  out.innerHTML = `<div class="stats">${tiles.join('')}</div>${valHtml}<div class="chart-cap"><span>Dinheiro recuperado ao longo do tempo (€, acima de 0 = já recuperaste o que investiste)</span></div><div id="gr-chart" class="chart"></div>${tbl}<ul class="im-list">${li.map((x) => `<li>${x}</li>`).join('')}</ul><p class="muted">Não é aconselhamento financeiro nem fiscal. Fora das contas: inquilinos que não pagam, obras grandes, mudanças de lei e comissões bancárias.</p>`;
  try {
    lineChart('gr-chart', 'Recuperação do investimento', [
      { name: 'Só com as rendas', data: L('cumCash'), fmt: fmt.eur, dashed: eqOn },
      ...(loan > 0 ? [{ name: '+ capital amortizado', data: L('cumEquity'), fmt: fmt.eur, dashed: !eqOn }] : []),
      ...(sale ? [{ name: 'Se vendesses nesse ano', data: L('ifSold'), fmt: fmt.eur }] : []),
    ], { notitle: true, refs: [{ y: 0, label: 'investimento recuperado' }] });
  } catch (e) { console.error('gráfico da recuperação:', e); }
}

// ---------- ligações para partilhar um guia (os valores vão no endereço, depois de #guia?)
const b64u = { enc: (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  dec: (s) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))) };
const GD_RUN = {};
const gdShareHtml = (kind) => `<p class="g-share"><button type="button" class="btn" data-share="${kind}">🔗 Copiar ligação para partilhar</button> <span class="muted">A ligação leva os valores que escreveste: partilha-a só com quem quiseres.</span></p>`;
function gdShareLink(kind) {
  let d;
  if (kind === 'where') d = G;
  else { const f = GD_RUN[kind].f; d = {}; [...f.elements].forEach((el) => { if (!el.name) return; if (el.type === 'checkbox') d[el.name] = el.checked; else if (el.value !== '') d[el.name] = el.value; }); }
  return `${location.origin}${location.pathname}#guia?g=${kind}&d=${b64u.enc(JSON.stringify(d))}`;
}
async function gdApplyShare(hash) {
  const q = new URLSearchParams(String(hash).split('?')[1] || '');
  const kind = q.get('g');
  let d = null;
  try { d = JSON.parse(b64u.dec(q.get('d') || '')); } catch { return false; }
  if (!kind || !d || typeof d !== 'object') return false;
  if (kind === 'where') {
    G = { ...gDefaults(), ...d }; gSave(); gFill(); gStep(5); GD_RUN.pick('where'); await gResults(); return true;
  }
  const R = GD_RUN[kind];
  if (!R) return false;
  R.pick();
  Object.entries(d).forEach(([k, v]) => { const el = R.f.elements[k]; if (!el || k === 'par' || (el.tagName === 'SELECT' && ![...el.options].some((x) => x.value === v))) return; if (el.type === 'checkbox') el.checked = !!v; else el.value = v; });
  if (R.f.par) { await gdParishes(R.f); if (d.par) R.f.par.value = d.par; }
  R.run();
  return true;
}

function initGuides() {
  const pick = (k) => {
    GD_RUN.pick = pick;
    document.querySelectorAll('#guide [data-guide]').forEach((d) => { d.hidden = d.dataset.guide !== k; });
    document.querySelectorAll('#guide [data-gp]').forEach((b) => { b.classList.toggle('on', b.dataset.gp === k); b.setAttribute('aria-selected', b.dataset.gp === k); });
    try { localStorage.setItem(GD_KEY + '.pick', k); } catch { /* */ }
  };
  document.querySelectorAll('#guide [data-gp]').forEach((b) => b.addEventListener('click', () => pick(b.dataset.gp)));
  let k0 = 'where';
  try { k0 = localStorage.getItem(GD_KEY + '.pick') || 'where'; } catch { /* */ }
  pick(document.querySelector(`#guide [data-guide="${k0}"]`) ? k0 : 'where');
  const saved = (() => { try { return JSON.parse(localStorage.getItem(GD_KEY) || '{}') || {}; } catch { return {}; } })();
  GD_RUN.pick = pick;
  const KIND = { gy: 'young', gl: 'loan', gs: 'landlord', gt: 'tenant', gv: 'sell', gn: 'land', gf: 'fi', ga: 'sign', gw: 'wait', gm: 'amort', gr: 'payback' };
  [['gy', gyRender], ['gl', glRender], ['gs', gsRender], ['gt', gtRender], ['gv', gvRender], ['gn', gnRender], ['gf', gfRender], ['ga', gaRender], ['gw', gwRender], ['gm', gmRender], ['gr', grRender]].forEach(([id, render]) => {
    const f = $(`#${id}-form`);
    const save = () => { const v = {}; [...f.elements].forEach((el) => { if (el.name) v[el.name] = el.type === 'checkbox' ? el.checked : el.value; }); saved[id] = v; try { localStorage.setItem(GD_KEY, JSON.stringify(saved)); } catch { /* */ } };
    const run = () => {
      save();
      try { render(); if ($(`#${id}-out .stats, #${id}-out table`)) $(`#${id}-out`).insertAdjacentHTML('beforeend', gdShareHtml(KIND[id])); } catch (e) { console.error(e); $(`#${id}-out`).innerHTML = '<p class="banner">Não foi possível calcular com estes valores.</p>'; }
    };
    GD_RUN[KIND[id]] = { f, run, pick: () => pick(KIND[id]) };
    Object.entries(saved[id] || {}).forEach(([k, v]) => { const el = f.elements[k]; if (el && el.type === 'checkbox') el.checked = !!v; else if (el && k !== 'par' && (el.tagName !== 'SELECT' || [...el.options].some((x) => x.value === v))) el.value = v; });
    if (f.par) {
      const parSaved = (saved[id] || {}).par;
      f.conc.addEventListener('change', () => gdParishes(f));
      if (f.conc.value.trim()) gdParishes(f).then(() => { if (parSaved) f.par.value = parSaved; if (id !== 'gt' || f.rent.value) run(); });
    }
    f.addEventListener('submit', (e) => { e.preventDefault(); run(); });
    f.addEventListener('change', (e) => { if (e.target.name !== 'conc' && $(`#${id}-out`).innerHTML) run(); });
    if (!f.par && f.loan && f.loan.value) run();
  });
  const gnf = $('#gn-form');
  gnf.ll.addEventListener('change', async () => { const ll = parseLL(gnf.ll.value); if (ll) { await gnLocate(ll[0], ll[1]); GD_RUN.land.run(); } });
  $('#gn-locate').addEventListener('click', () => {
    if (!navigator.geolocation) { $('#gn-out').innerHTML = '<p class="banner">Este browser não dá a localização: escreve as coordenadas.</p>'; return; }
    navigator.geolocation.getCurrentPosition(async (pos) => { await gnLocate(pos.coords.latitude, pos.coords.longitude); GD_RUN.land.run(); },
      () => { $('#gn-out').innerHTML = '<p class="banner">Sem acesso à localização: escreve as coordenadas.</p>'; }, { enableHighAccuracy: true, timeout: 15000 });
  });
  $('#guide').addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-share]');
    if (!b) return;
    const link = gdShareLink(b.dataset.share);
    try { await navigator.clipboard.writeText(link); b.textContent = '✓ Ligação copiada'; }
    catch { window.prompt('Copia esta ligação:', link); }
    setTimeout(() => { b.textContent = '🔗 Copiar ligação para partilhar'; }, 2500);
  });
}

const TABS = {
  mercado: ['summary', 'national', 'changes', 'mapsec', 'detail', 'compare', 'ranking'],
  guia: ['guide'],
  seguir: ['follow'],
  comprar: ['afford'],
  arrendar: ['rent'],
  investir: ['invest'],
  imovel: ['imovel'],
  perspetivas: ['outlook'],
  metodo: ['books', 'howto', 'backtest'],
};
let TAB = 'mercado';
const tabOf = (id) => Object.keys(TABS).find((k) => TABS[k].includes(id));
function showTab(tab, target) {
  if (!TABS[tab]) tab = 'mercado';
  const changed = tab !== TAB;
  TAB = tab;
  Object.entries(TABS).forEach(([k, ids]) => ids.forEach((id) => { const el = document.getElementById(id); if (el) el.classList.toggle('off', k !== tab); }));
  document.querySelectorAll('#topnav a[data-tab]').forEach((a) => { const on = a.dataset.tab === tab; a.classList.toggle('active', on); a.setAttribute('aria-selected', on); });
  if (location.hash.slice(1) !== tab) history.replaceState(null, '', '#' + tab);
  // gráficos e mapa criados com o separador escondido ficam com tamanho 0: redimensionar ao mostrar
  requestAnimationFrame(() => { Object.values(charts).forEach((c) => c.resize()); if (MAP && tab === 'mercado') MAP.resize(); });
  if (target) { const el = document.getElementById(target); if (el) requestAnimationFrame(() => el.scrollIntoView({ behavior: changed ? 'auto' : 'smooth', block: 'start' })); }
  else if (changed) window.scrollTo(0, 0);
}
function goTo(id) { showTab(tabOf(id) || 'mercado', id); }
function initTopNav() {
  const fromHash = () => {
    const full = location.hash.slice(1), h = full.split('?')[0];
    if (h === 'guia' && full.includes('?')) { showTab('guia'); gdApplyShare(full).catch((x) => console.error(x)); return; }
    const c = /^c-(\d{4})$/.exec(h);
    if (c && BY[c[1]]) { showTab('mercado'); select(c[1]); return; }   // ligação direta a um concelho (ex.: dos feeds RSS)
    if (TABS[h]) showTab(h);
    else if (tabOf(h)) goTo(h);                 // ligações antigas (#ranking, #outlook…) continuam a funcionar
    else showTab('mercado');
  };
  window.addEventListener('hashchange', fromHash);
  fromHash();
}

async function main() {
  try {
    [MUNIS, NAT, META] = await Promise.all([j('data/municipalities.json'), j('data/national.json'), j('data/meta.json')]);
  } catch (e) {
    document.querySelector('main').innerHTML = `<div class="card"><p>Não foi possível carregar os dados (${esc(e.message)}). Se abriu o ficheiro diretamente, sirva a pasta por HTTP: <code>python -m http.server -d site</code>.</p></div>`;
    return;
  }
  // em paralelo; séries por concelho e freguesias só são descarregadas quando são precisas (ver ensureSeries/ensurePar)
  const opt = (path) => j(path).catch(() => null);
  [GEO, BT, OL] = await Promise.all([opt('data/concelhos.geojson'), opt('data/backtest.json'), opt('data/outlook.json')]);
  CH = OL && OL.changes ? OL.changes : null;
  MUNIS.forEach((m) => (BY[m.dico] = m));
  $('#stamp').textContent = `Atualizado ${META.built_at.slice(0, 10)} · último período de preços: ${META.latest_price_period} · ${META.n_municipalities} concelhos`;
  $('#demo-banner').hidden = !META.demo;
  $('#disclaimer').textContent = META.disclaimer;
  try { renderSources(); } catch (e) { console.error('fontes:', e); }
  $('#metric').addEventListener('change', updateMetric);
  $('#metric-f').addEventListener('change', updateMetric);
  $('#lvlnav').addEventListener('click', (e) => { const b = e.target.closest('[data-lvl]'); if (b) setLevel(b.dataset.lvl); });
  $('#par-list').addEventListener('click', (e) => { const a = e.target.closest('a[data-d]'); if (a) { e.preventDefault(); select(a.dataset.d); } });
  document.querySelector('.mapnav').addEventListener('click', (e) => { const b = e.target.closest('[data-b]'); if (b) fitTo(b.dataset.b); });
  $('#euribor-sel').addEventListener('change', renderEuribor);
  $('#search').addEventListener('input', renderTable);
  $('#table').addEventListener('click', (e) => {
    if (e.target.closest('.info')) return;
    const th = e.target.closest('th'), tr = e.target.closest('tbody tr');
    if (th) { const k = th.dataset.k; sortDir = k === sortKey ? -sortDir : (k === 'name' ? 1 : -1); sortKey = k; renderTable(); }
    else if (tr) select(tr.dataset.d);
  });
  $('#d-compare').addEventListener('click', () => selected && toggleCompare(selected));
  $('#c-clear').addEventListener('click', () => { compare.length = 0; renderCompare(); });
  $('#c-chips').addEventListener('click', (e) => { const c = e.target.closest('.chip'); if (c) toggleCompare(c.dataset.d); });
  $('#c-metric').addEventListener('change', (e) => { compareMetric = e.target.value; renderCompare(); });
  // Cada parte é isolada: uma falha (por exemplo o mapa/WebGL no Safari) não impede as restantes.
  const safe = (name, fn) => { try { fn(); } catch (e) { console.error(`Falha em ${name}:`, e); return e; } };
  safe('painel nacional', renderNational);
  safe('resumo', renderSummary);
  safe('o meu imóvel', initImovel);
  safe('investir', initInvest);
  safe('guia', initGuide);
  safe('guias', initGuides);
  safe('arrendar', initRent);
  safe('comprar casa', initAfford);
  // indicadores do mapa sem nenhum valor nesta build (ex.: fonte que falhou) não aparecem na lista
  safe('métricas vazias', () => {
    [...$('#metric').options].forEach((o) => {
      const g = METRIC_VAL[o.value];
      // 'ru' depende do rendimento indicado em "Arrendar": fica sempre (sem rendimento, o mapa fica cinzento)
      if (g && o.value !== 'ru' && !MUNIS.some((m) => g(m) != null)) o.remove();
    });
  });
  safe('seguidos', renderFollow);
  $('#d-follow').addEventListener('click', () => selected && toggleFollow(selected));
  $('#d-print').addEventListener('click', () => { document.body.classList.add('print-ficha'); window.print(); setTimeout(() => document.body.classList.remove('print-ficha'), 500); });
  window.addEventListener('beforeprint', () => { document.body.classList.add('printing'); printColors(true); Object.values(charts).forEach((c) => c.resize()); });
  window.addEventListener('afterprint', () => { document.body.classList.remove('printing'); printColors(false); Object.values(charts).forEach((c) => c.resize()); });
  $('#follow-add').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = e.target.conc, name = inp.value.trim().toLowerCase(), m = MUNIS.find((x) => x.name.toLowerCase() === name);
    const msg = $('#follow-msg');
    if (!m) { msg.textContent = name ? 'Concelho não encontrado: escolhe um nome da lista.' : 'Escreve o nome de um concelho.'; return; }
    if (FOLLOW.includes(m.dico)) { msg.textContent = `Já segues ${m.name}.`; return; }
    toggleFollow(m.dico); inp.value = ''; msg.textContent = `A seguir ${m.name}.`;
  });
  $('#follow-body').addEventListener('click', (e) => {
    const u = e.target.closest('[data-unfollow]'); if (u) { toggleFollow(u.dataset.unfollow); return; }
    const a = e.target.closest('a[data-d]'); if (a) { e.preventDefault(); select(a.dataset.d); }
  });
  safe('ranking', () => { renderTable(); renderRankingSummary(); });
  safe('backtest', renderBacktest);
  safe('perspetivas', renderOutlook);
  safe('o que mudou', renderChanges);
  $('#changes-body').addEventListener('click', (e) => { const a = e.target.closest('a[data-d]'); if (a) { e.preventDefault(); select(a.dataset.d); } });
  $('#outlook-body').addEventListener('click', (e) => {
    const a = e.target.closest('a[data-d]');
    if (a) { e.preventDefault(); select(a.dataset.d); }
  });
  safe('navegação', initTopNav);
  const mapErr = safe('mapa', initMap);
  if (mapErr) {
    $('#map').innerHTML = '<p class="muted" style="padding:16px">Não foi possível iniciar o mapa neste browser (WebGL?). O resto do painel funciona.</p>';
    $('#legend').innerHTML = '';
  }
  window.addEventListener('resize', () => Object.values(charts).forEach((c) => c.resize()));
  // as séries por concelho descarregam-se em segundo plano, depois de o resto aparecer
  setTimeout(ensureSeries, 1200);
}
main();
})();
