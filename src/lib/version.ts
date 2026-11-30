// Versão do sistema. A cada publicação nova: soma 0,01 em APP_VERSION
// (1.00 -> 1.01 -> 1.02...) e acrescenta uma entrada NO TOPO de CHANGELOG.
export const APP_VERSION = "1.15";

export interface ChangelogEntry {
  version: string;
  date: string;
  notes: string[];
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: "1.15",
    date: "2026-11-30",
    notes: [
      "App do motorista: novo módulo Documentos com os PDFs da empresa (procedimentos, fichas, licenças), lidos dentro do app e guardados no celular para abrir sem internet. O Admin cadastra em Administração > Documentos dos motoristas, com validade opcional: documento vencido sai do app sozinho e a tela avisa os vencidos e os que vencem em 30 dias.",
      "KM Btech: os XML de CT-e enviados pelo ERP ao Gmail entram sozinhos (a cada 15 minutos) na viagem em aberto da placa, só os da Btech, com a aba CT-e para os que não encaixaram; a nova viagem cria a carga na Programação com a ordem de embarque e se liga à carga que já existe.",
      "KM Btech spot: frete previsto = piso ANTT + acréscimo (10%, editável em Ajustes), novos equipamentos (Truck 3 eixos, Carreta 5 eixos 23 t e Carreta 6 eixos 35 t), viagem aberta até a volta e fechada pelo odômetro, e lançamento sem entregas (entram pelos CT-e).",
      "Cotação: botão Calcular pedágio pela WikiRota, com as praças e a rota detalhada no mapa (consulta guardada por 30 dias).",
      "Programação: Mapa da frota com a posição atual dos veículos (rastreadores pela A52), tela de Disponibilidade de motoristas, caminhões e carretas, visualização em quadro (coluna por cliente) e placas no estilo Mercosul.",
      "Comprovantes: a equipe anexa o comprovante quando o motorista não lançou e corrige peso, NF, CT-e e cliente; rascunho no celular e foto pela galeria no comprovante e no check-list diário.",
      "Abastecimento: média calculada de tanque cheio a tanque cheio (os parciais somam no próximo) e destaque das médias fora do normal.",
      "Janelas só fecham pelos botões ou Esc (não mais ao clicar fora).",
    ],
  },
  {
    version: "1.14",
    date: "2026-11-06",
    notes: [
      "KM Btech dentro do CotaFlow: o controle de quilometragem do contrato dedicado Btech (antes um app separado) com painel de saldo por placa e produtividade mínima, viagens (abrir no carregamento lendo os XML de CT-e/NF-e, compensação de saldo com o texto para o CT-e, fechar na volta pelo odômetro), entregas e comprovantes, relatórios com Excel e PDF e ajustes de tarifas, regras, rotas e acertos. Todo o histórico foi importado e o saldo confere com o app anterior.",
      "Portal do cliente: a Btech passa a consultar o controle de km na aba Controle de km, sem os dados internos da Transbochnia.",
      "CIOT dos agregados: cadastro de agregados, dados do veículo e do motorista para o CIOT, e tela Programação > CIOT com as cargas de agregado, ficha pronta para o e-Frete (com botão de copiar em cada campo), checagem do piso ANTT e registro do número do CIOT.",
      "Cotação: campo de carga e descarga logo após o frete (entra na base do ICMS e no piso ANTT) e cotação por tonelada com a lotação mínima na tela e no PDF.",
      "Manutenção: aba Ordem de Serviço (salvar e imprimir), relatos do motorista em destaque no quadro de defeitos e quadro com recolher por coluna e entradas passando por Em oficina.",
      "Comprovantes: envio por e-mail pelo Gmail do CotaFlow com as fotos anexadas e o e-mail do cliente já preenchido.",
      "Dashboard da programação com filtro de placa e mudança de status; abastecimento com casas decimais automáticas; rascunho automático no check-list mensal.",
    ],
  },
  {
    version: "1.13",
    date: "2026-10-22",
    notes: [
      "Ordem de embarque da Btech (São José dos Pinhais): lançamento das linhas (OC, produto, compartimentos, peso e destino) na carga da Programação e PDF igual à planilha, que o motorista também baixa no app.",
      "Nova tela Programação > Comprovantes: cargas com e sem comprovante por cliente e destino, busca por NF e CTE, e alerta das viagens concluídas há 3 dias ou mais sem todos os comprovantes.",
      "Comprovante de entrega: botão Baixar para salvar as fotos do canhoto e do ticket.",
      "Programação: o campo Destino virou Entregas e aceita a mesma cidade mais de uma vez (Cidade/UF e Cidade/UF (2)), com um comprovante para cada entrega; as faixas de manutenção, capacitações e bloco de notas foram reorganizadas e a de capacitações abre recolhida.",
      "Portal do cliente: perfil Cliente (acesso externo) que vê só os comprovantes das empresas ligadas a ele, com fotos e download; o perfil é bloqueado em todo o resto do sistema.",
      "Check-list mensal das placas: perfil Check-list mensal para o funcionário da base, formulários de semirreboque e de truck/cavalo com S/N/N/A, vencimentos obrigatórios, aviso de vencimento diferente do cadastro, assinatura escrita do responsável e do motorista, painel dos 30 dias e PDF.",
      "Manutenção: novas categorias Caixa de Câmbio, Diferencial, Preventiva e Corretiva; oficinas cadastradas.",
    ],
  },
  {
    version: "1.12",
    date: "2026-10-19",
    notes: [
      "App do motorista offline: abre sem internet (depois de aberto uma vez com sinal), com as telas e os dados de apoio guardados no celular.",
      "Fila de envio: abastecimento, relato de defeito, comprovante de entrega e check-list podem ser lançados sem sinal, com fotos e a hora real do preenchimento, e seguem sozinhos quando o sinal volta, sem duplicar.",
      "Lançamento recusado ao enviar: o motorista corrige no próprio app (ou descarta) e a equipe é avisada por uma faixa na Programação, no Abastecimento e na Manutenção.",
      "Capacitações por placa: CIV, CIPP e cronotacógrafo (preliminar ou definitivo) com data de vencimento, lançadas na tela Veículos; cavalo tem CIV e cronotacógrafo, truck e bitruck têm os três, semi-reboque tem CIV e CIPP.",
      "Alertas de vencimento (7 dias antes e vencidas) na faixa da Programação, que pode ser recolhida, e ao escolher a placa na carga; sem bloquear o lançamento.",
      "Nova tela Programação > Capacitações: painel com vencidas, vencendo e em dia, vencimentos por mês, situação por tipo de veículo e lista do mais urgente ao mais distante.",
    ],
  },
  {
    version: "1.11",
    date: "2026-10-16",
    notes: [
      "Abastecimento no app do motorista: lançamento de diesel e ARLA (substitui a folha de papel) com data, placa da frota, posto e valor por litro fora do pátio, km, litros e se completou o tanque; a foto do odômetro é obrigatória.",
      "Novo perfil Abastecimento: tela com resumo do mês por placa, média de cada tanque cheio, filtros (período, placa, motorista, combustível), correção e exclusão de lançamentos, ver a foto e exportar planilha. Vê a Programação do dia somente para leitura.",
      "Dashboard do abastecimento: rankings de caminhões e de motoristas pela melhor média (km/l), filtro por tipo de veículo (cavalo, truck, bitruck), média por tipo e evolução mensal.",
      "Cadastro de oficinas em Cadastros, igual ao de clientes (razão social, fantasia, CNPJ/CPF e segmento).",
      "Usuários: o acesso do motorista ao app nasce junto com o cadastro dele (CPF e 6 primeiros dígitos), acompanha a troca de CPF e é bloqueado ao excluí-lo.",
    ],
  },
  {
    version: "1.10",
    date: "2026-10-16",
    notes: [
      "Administração de usuários (só admin): tela Usuários para cadastrar a equipe com senha temporária, mudar perfil, editar nome, redefinir senha, bloquear e desbloquear; tudo fica registrado.",
      "Perfis fixos: Admin, Comercial, Logística, Manutenção e Motorista. O novo perfil Comercial edita cotações, propostas, clientes e tabelas e só lê Programação e Manutenção.",
      "Motoristas: botão Criar acesso no cadastro (login = CPF, senha = 6 primeiros dígitos do CPF).",
      "Programação: os blocos de cliente podem ser arrastados para definir a ordem, que vale para todos os dias e para toda a equipe.",
    ],
  },
  {
    version: "1.09",
    date: "2026-10-16",
    notes: [
      "Programação: bloco de notas do dia, um texto livre por data, compartilhado pela equipe e salvo automaticamente.",
      "Observações da carga em tópicos (botão Observações, amarelo quando há anotação): cada uma com origem (equipe ou motorista) e data/hora, com editar e excluir. O motorista vê só as observações que ele mesmo mandou.",
      "App do motorista: observação opcional junto com o comprovante de entrega, que entra como tópico nas observações da carga.",
      "App do motorista: no relato de defeito, campo de placa com sugestões da frota (placas da carga do dia primeiro).",
      "Programação: tela mais larga (padrão para as telas de lista), destinos e motoristas sem quebra de linha, status Lavando removido, e o Voltar de uma cotação aberta pela Programação retorna ao mesmo dia.",
      "Cidades: busca e validação ignoram acentos e maiúsculas, duplicadas removidas; origem e destino da Programação só aceitam cidades cadastradas.",
      "Botão Voltar no lugar das setas em todas as telas.",
    ],
  },
  {
    version: "1.08",
    date: "2026-10-15",
    notes: [
      "Comprovante de entrega no app do motorista: para cada destino da carga, ele lança nome do cliente, nota fiscal, CTE, peso da NF e peso descarregado (em kg) e envia a foto do canhoto e do ticket de pesagem (obrigatória).",
      "Programação: cada destino é clicável e abre o comprovante enviado, com os dados, a diferença de peso e as fotos; destinos com comprovante ficam marcados com ✓. Quem edita a programação pode apagar um comprovante lançado errado.",
      "Comprovante: botão Enviar por e-mail copia o texto (dados e Link da imagem clicáveis, válidos por 7 dias) e abre um e-mail novo no Outlook na web com assunto no padrão CANHOTO CTE (número do CTE); basta colar no corpo.",
      "Quando uma carga recebe o comprovante de todos os destinos, o status muda sozinho para Entrega Concluída e a Programação mostra o alerta Encerrar MDF-e até o programador marcar como encerrado.",
      "Acesso dos motoristas: login com o CPF e senha inicial fixa (6 primeiros dígitos do CPF), sem troca obrigatória.",
    ],
  },
  {
    version: "1.07",
    date: "2026-10-17",
    notes: [
      "App do motorista (instalável no Android e no iPhone): login com CPF, troca de senha no primeiro acesso e tela com as cargas do dia.",
      "Check-list diário digital, com itens editáveis pela Manutenção, foto sorteada em 2 itens, hora e posição; cada problema marcado vira um defeito na triagem da manutenção.",
      "Relato de defeito pelo motorista, com categoria, gravidade e fotos, direto na triagem.",
      "Tela própria de Check-lists dentro de Manutenção: o check-list é obrigatório todo dia para todo motorista com acesso ao app (tenha ou não carga), com alerta de quem não fez hoje, aderência, ranking por motorista e histórico com detalhe, fotos e local; sinaliza check-list feito rápido demais.",
      "Manutenção: fotos nos defeitos.",
      "Segurança: o perfil motorista só vê as próprias cargas, relatos e check-lists; cotações, preços, clientes e CPFs ficam fechados para ele.",
    ],
  },
  {
    version: "1.06",
    date: "2026-10-16",
    notes: [
      "Manutenção: defeitos relatados com triagem (Triagem, Agendada, Em oficina, Concluída), com categoria, gravidade (Pode rodar, Atenção, Parado) e meta de 4h na triagem.",
      "Do defeito agendado, a placa dá entrada na oficina com os dados já preenchidos; ao liberar a placa, o defeito conclui sozinho.",
      "Dashboard de manutenção: disponibilidade da frota (meta 95%), reincidência de defeitos em 30 dias e ranking de defeitos por categoria.",
      "Programação: placa com defeito Parado fica bloqueada para iniciar viagem; Atenção e Pode rodar geram alerta amarelo na linha da carga e na faixa de manutenção.",
    ],
  },
  {
    version: "1.05",
    date: "2026-10-15",
    notes: [
      "Nova área de Manutenção (perfil próprio): lança a entrada da placa na oficina, com data e hora (pode ser retroativa), oficina, tipo de serviço (preventiva ou corretiva), serviço, previsão de saída, quilometragem, custo e observações, e libera a placa quando ela sai.",
      "Dashboard de manutenção: histórico por período, placa, oficina e tipo; tempo parado por placa; ranking de oficinas; custo e placas em manutenção agora.",
      "Programação integrada: carga com placa em manutenção fica em vermelho com alerta; Lavando, Carregando e Carregado em Viagem ficam bloqueados até a placa ser liberada. Ao lançar a entrada, o sistema avisa quais cargas programadas usam a placa.",
    ],
  },
  {
    version: "1.04",
    date: "2026-10-14",
    notes: [
      "Novo Dashboard da programação: filtra por período e cliente, mostra as cargas por status (clique num status para ver só aquelas cargas), total de toneladas, cargas por dia e cargas atrasadas.",
      "Programação: bloqueio de placas com viagem em aberto (só Programado é liberado; Lavando, Carregando e Carregado em Viagem exigem a viagem anterior concluída).",
      "Programação: vários destinos por carregamento, exibidos como Diversos; sugestão de cidades em Origem e Destino com navegação pelo teclado.",
      "Programação: os status do topo são clicáveis e filtram a lista; peso passa a ser guardado só em toneladas (número).",
      "Cidades: a tabela de cidades guarda só Cidade/UF.",
      "Login e troca de senha com verificação anti-robô (Cloudflare Turnstile).",
      "Botões de Editar e Excluir animados no modo escuro; cursor de mão em tudo que é clicável.",
    ],
  },
  {
    version: "1.03",
    date: "2026-10-07",
    notes: [
      "Menu lateral: abre pelos 3 tracinhos, com grupos que se expandem (Comercial, Programação, Cadastros, Tabelas de frete) e a página atual destacada.",
      "Modo escuro: botão de sol/lua no topo, segue o tema do computador na primeira visita e lembra a sua escolha.",
      "Botões de ação (Detalhes, PDF, Editar, Excluir...) com visual de botão em todas as listas.",
      "Listas de cotações, lotes, clientes, veículos, ICMS e ANTT padronizadas em tabela no computador e cartões no celular.",
      "Acessibilidade: foco visível no teclado, janelas que prendem o foco e devolvem ao fechar, campos com rótulos ligados e cores com mais contraste.",
      "Botão da página inicial e item do menu renomeados (Nova cotação, Cotações em Lote).",
      "Novo seletor de data na programação, com setas em bloco único (componente reutilizável).",
      "Troca de senha mais segura: pede a senha atual e encerra as outras sessões abertas depois da troca.",
    ],
  },
  {
    version: "1.02",
    date: "2026-10-06",
    notes: [
      "Nova aba Propostas Comerciais: guarda o HTML das propostas e gera um link próprio para enviar ao cliente.",
      "O cliente abre o link sem login e só lê; o link pode ser desativado ou ter validade.",
      "Confirmação de leitura: mostra quantas vezes a proposta foi aberta, a primeira e a última visualização.",
      "Só o perfil Comercial gerencia as propostas.",
      "Menu interno da proposta (links de seção) funciona sem quebrar o link e sem contar como nova visualização.",
      "Novo status Entrega Concluída na programação de carregamento.",
      "Lista de cotações paginada (50 por página) e busca na lista de clientes.",
      "Avisos e confirmações do próprio sistema no lugar das janelas do navegador, e aviso quando a sessão expira.",
      "Seletores com busca para cliente, placas e motorista na programação, e botão Novo Embarque.",
      "Impressão da programação do dia e troca de senha pelo cabeçalho.",
      "Carregamento mais rápido: lista de municípios em cache e verificação de login sem ida ao banco.",
    ],
  },
  {
    version: "1.01",
    date: "2026-10-05",
    notes: [
      "Novo módulo Programação: agenda de carregamentos por dia, agrupada por cliente, com carga, peso, placa, motorista, horário e status.",
      "Status do carregamento: Programado, Lavando, Carregando e Carregado em Viagem.",
      "Vínculo opcional com uma cotação e lançamento de dias futuros.",
      "Novo perfil Logística, que altera a programação e continua só lendo o resto.",
      "Origem, destino e placa do semi-reboque na programação, com colunas que só aparecem quando preenchidas.",
      "Cadastro de frota (cavalos, semi-reboques, trucks e bitrucks) e de motoristas, com apelido.",
      "Clientes com Razão Social e Nome Fantasia, edição e exclusão, e lista com rolagem.",
      "Programação só aceita cliente, placas e motorista cadastrados.",
      "Na lista da programação, as colunas de placa passam a se chamar Cavalo e Carreta.",
      "Duplicar dia na programação: copia as cargas escolhidas para outra data, sem apagar o que já estiver lançado nela.",
      "Na programação só é possível vincular cotações vigentes.",
    ],
  },
  {
    version: "1.00",
    date: "2026-10-05",
    notes: [
      "Login com perfis: Comercial (altera tudo) e Logística (somente leitura).",
      "Cotações com Revisão 00/01/02, status vigente/obsoleta e exclusão individual ou em lote.",
      "Layout de PDF por cliente (padrão e Kemin) e número de cotação do cliente.",
      "Nova página inicial e nova tela de login.",
      "Campos de valor em reais com máscara automática.",
    ],
  },
];
