# Mudanças

## 3.6.5 — 31/12/2026 · Limpeza dos avisos de segurança

- Texto que vem de fora (RSS, IBGE) agora é lido num documento separado, onde nenhum script nem imagem roda ou carrega; antes a barreira era só a política de segurança da página.
- Função `alerts` (v3): numa falha interna, o motivo só vai para o agendador do próprio banco; quem chama de fora recebe um aviso simples.
- GitHub: análise de segurança do código (CodeQL) toda semana e a cada mudança; o código principal não pode mais ser apagado nem reescrito.

## 3.6.4 — 31/12/2026 · Proteção mais apertada

- A página só aceita código do próprio site e, de reserva, os 4 arquivos exatos das bibliotecas (antes valia qualquer pacote do jsDelivr e do unpkg).
- Robôs do GitHub com as ações travadas por versão e Node 24.

## 3.6.3 — 31/12/2026 · Falha de internet não tira mais ninguém da conta

- Antes, se o navegador ficasse ~30 s sem falar com o servidor de contas com o acesso vencido, o site virava "visitante" (botão Entrar, páginas PRO com "Crie sua conta") mesmo com a conta ainda guardada no aparelho. Agora aparece "Reconectando…", as páginas da conta esperam com **Tentar agora** e tudo volta sozinho (3 s, 5 s, 8 s… até 30 s) quando o servidor responde. Só a recusa do servidor ou o "Sair" levam para "Entrar", e o site diz quando a sessão terminou.
- Enquanto espera, nada da conta é lido nem gravado (um Portfolio Vault vazio enganaria). Com a conta já aberta, uma falha ao reler o plano não fecha as páginas PRO.
- Login: falha de rede tenta mais 2 vezes sozinho; se não der, diz se é a internet, o servidor ou algo bloqueando (antivírus, extensão, VPN, rede) e entra sozinho quando o servidor responder. Senha errada continua respondendo na hora.
- **Sair vale só para este aparelho** (o padrão da biblioteca derrubava a conta em todos: sair no PC desconectava o celular). Trocar a senha continua desconectando os outros. Sair sem internet agora apaga a sessão de verdade.
- Bibliotecas (login e gráficos) servidas pelo próprio site, com a mesma conferência de integridade; jsDelivr e unpkg ficam de reserva.
- Site fora do ar ou internet muito lenta: abre a última página guardada depois de 5 s. Um erro passageiro do site não toma mais o lugar do app.
- Servidor: **vigia dos sistemas** (migração `07_vigia.sql`, já aplicada): o próprio banco consulta LicitaFácil, Meu Caixa, NexusGov e Nexus Calendar ao longo do dia, para nenhum banco grátis pausar mesmo se o GitHub desligar os agendamentos.
- Testes: `dev/test-conexao.mjs` (29 verificações) e duas checagens do Vault que dependiam do dia do mês.

## 3.6.2 — 14/11/2026 · Render: horas grátis bem aproveitadas (CREDIX acordado ~22 h por dia)

- O Render grátis dá 750 h por mês para a conta inteira e desliga o serviço depois de 15 min sem acesso. Os monitores do UptimeRobot (de 5 em 5 min) deixavam as APIs do CREDIX e do LicitaFácil acordadas 24 h: ~650 h gastas até 14/11, e as horas acabariam por volta de 16/11 (o Render suspende tudo até o dia 1º).
- Agora o banco do NEXUS acorda o CREDIX numa janela por dia que cabe na cota do mês (migração `06_render_acordado.sql`, pg_cron `nexus-render-acordado` a cada 10 min): a janela = o que sobra da cota ÷ dias que faltam, centrada às 13h30 de Brasília e recalculada todo dia. A partir de dezembro, ~22 h por dia (dorme só de madrugada); no resto de novembro, ~4,8 h por dia (11h–16h), com o que sobrou do mês.
- LicitaFácil: o site dele usa a API da Vercel (o Render é só reserva e acorda sozinho se precisar), então as horas do Render vão para o CREDIX. O monitor do UptimeRobot passou a conferir a API da Vercel (de 5 em 5 min, sem gastar hora do Render, e mantém o banco dele ativo); o workflow "Manter banco ativo" do LicitaFácil só chama a Vercel.
- CREDIX: monitor do UptimeRobot pausado; o "Manter sistema ativo" continua falando com o banco 4 vezes por dia e confere a API 1 vez, às 13h17 (dentro da janela).
- Robô: confere o CREDIX só às 13h de Brasília (nunca o acorda fora de hora) e o LicitaFácil pela Vercel; Painel do administrador com os nomes novos.
- Testes: `dev/supabase/test/render.sql` (dia útil, fim de semana, virada do mês, cota esgotada, desligado, CREDIX em dezembro) e o robô com uma execução de madrugada.
- Reverter: `select cron.unschedule('nexus-render-acordado');` e retomar o monitor do CREDIX no UptimeRobot.

## 3.6.1 — 13/11/2026 · Alertas: envio conferido de ponta a ponta e reforços

- **Envio conferido num serviço de notificações de verdade** (o da Mozilla, usado pelo Firefox): a função `alerts` ganhou um auto-teste (`mode: "probe"`, só com a chave do agendador) que registra um aparelho de teste, envia com as chaves de produção e confere se a mensagem chega e abre igual à enviada. Em 13/11: aceita e entregue em 0,8 s. Não toca em contas nem em aparelhos de clientes.
- Segurança: um aparelho só entra com endereço dos serviços de notificação conhecidos (Google, Mozilla, Apple, Microsoft) — regra no banco (migração `05_alertas_reforco.sql`) e na função. Antes, qualquer endereço https era aceito e uma conta mal-intencionada poderia fazer o servidor mandar pedidos para outro site.
- Confiabilidade: nova tentativa quando o serviço de notificações falha por um instante; cotação parada há mais de 2 h (par suspenso, fonte travada) não dispara alerta; alertas e aparelhos lidos de 1000 em 1000; Binance consultada em lotes (um par retirado não atrasa os outros); se o navegador troca ou perde a inscrição, o app refaz sozinho ao abrir; quando o teste não chega, o aviso mostra o motivo.
- Banco: limpeza diária do histórico do agendador (crescia 1.440 linhas por dia, para sempre).
- Testes novos: `dev/test-alerts-fn.mjs` (a função inteira no Node, com banco, Binance e serviço de notificações simulados: 2.300 alertas, paginação, cotação parada, nova tentativa, aparelho cancelado); alertas com 75 verificações; app com mais 5.
- Permissões do fim da migração 05 (REVOKE/GRANT): aplicadas pelo dono no SQL Editor em 14/11 (o conector foi bloqueado para mudança de permissão). Conferido: visitante sem login não chama mais nenhuma função dos alertas e o servidor seguiu sem erro.

## 3.6.0 — 12/11/2026 · Alertas no celular (preço e eventos)
- **Página nova Alertas** (menu Sua conta, grátis com conta): notificação no celular e no computador, mesmo com o site fechado.
  - **Alerta de preço:** qualquer moeda; passar de / cair abaixo de um valor em US$ ou R$, ou subir/cair X% em 24 h; uma vez ou toda vez que cruzar (rearma depois de voltar 0,3%); anotação; atalhos ±5%/±10%; preço agora e distância ao alvo ao vivo; pausar e apagar. Plano grátis: 3 ativos; PRO e teste: 30.
  - **Avisos de eventos:** automáticos para os eventos importantes (EUA, Brasil, cripto; alto ou médio impacto; 15 min, 30 min, 1 h ou 1 dia antes), programados para os próximos 60 dias, ou um a um pelo **sino** na página Eventos do mercado (lista, destaque e janela de detalhes).
  - Aparelhos que recebem (com teste), histórico das notificações (entregue em quantos aparelhos), instruções para iPhone (app instalado) e para notificações bloqueadas.
- Atalhos: botão **Alerta** no menu Gráfico e "Criar alerta de preço" no menu de cada cartão do Dashboard.
- Servidor: o banco chama a função `alerts` a cada minuto (Binance; moedas fora dela pelo CoinGecko); Web Push com criptografia padrão (VAPID + aes128gcm), chaves geradas no próprio servidor. Painel do administrador mostra a situação (última verificação, aparelhos, enviadas em 24 h).
- Sair da conta tira este aparelho da lista de quem recebe.
- Correção: a página Eventos do mercado aberta direto (sem passar pelo Dashboard) agora carrega também o IBGE e a agenda do robô.
- Eventos do mercado: no celular a lista dos próximos 30 dias virou cartões (hora e país, evento, quando e sino), sem rolar para o lado; no computador e no tablet o nome do evento quebra a linha e a tabela cabe inteira (o sino fica sempre à vista).
- Menu cabe sem rolar também em 1280×600 com o item novo e o administrador.
- Robustez: a chave pública do servidor é sempre a atual (se mudar, a inscrição antiga do aparelho é trocada e sai da conta); o que foi marcado no sino nunca é trocado pelos avisos automáticos; tocar na notificação abre só a janela do próprio app (a raiz não pega a do /beta/).

## 3.5.1 — 07/11/2026 · Gráficos sem travar, altura ajustável e datas em todos
- **Arrastar e dar zoom sem travar:** a etiqueta com o nome da linha, as legendas e a cruz dos painéis sincronizados passaram a ser desenhadas uma vez por quadro (antes, cada movimento do mouse refazia a página várias vezes). No Bitcoin Lab com velas e dois painéis, o pior quadro durante o arraste caiu de ~500 ms para 17 ms (teste em `dev/perf-chart.mjs`); no menu Gráfico, de 83 ms para 17 ms.
- **Altura ajustável em todos os gráficos do site:** alça embaixo de cada gráfico e de cada painel (arrastar com o mouse ou o dedo, setas do teclado; dois cliques voltam à altura padrão). A altura fica salva por gráfico neste aparelho.
- **Datas embaixo de cada gráfico:** o eixo de datas aparece em todos, inclusive em cada painel do Bitcoin Lab (MVRV Z-Score, MVRV…), no RSI do menu Gráfico e na janela do RSI do Dashboard, com a data do ponto apontado.
- **Arrastar para cima e para baixo** move o eixo de preço em todos os gráficos (como no menu Gráfico); aparece o botão **Auto** para voltar ao ajuste automático (ou dois cliques no gráfico).
- Bitcoin Lab: a atualização de 15 em 15 s espera você parar de mexer no gráfico; painéis um pouco mais altos para caber o eixo de datas.
- Eixo de preço mostra "0" em vez de "0,00000000". Datas formatadas com cache (legendas mais leves).

## 3.5.0 — 06/11/2026 · Visual mais vivo, Bitcoin Lab ampliado e página Eventos do mercado
- **Todos os gráficos:** ao passar o mouse perto de uma linha aparece o nome dela, a cor e o valor (como no TradingView); a linha apontada fica em destaque.
- **Bitcoin Lab:** linhas de múltiplos com nome no eixo (MVRV ×0,8…3,9, STH ×0,6…1,6, Mayer ×0,63…2,4, LTH ×0,77…11) e **linha personalizada** (preço-base × múltiplo); gráfico em **velas** (Binance, desde 2017) ou linha; botão **"?"** explica a escala log; **Tela cheia** em destaque (botão principal e atalho dentro do gráfico); cartões de **Sinais do ciclo** coloridos por estado (longe, perto, ativo, extremo), menores, com o botão "no gráfico"; lista de indicadores com grupos coloridos e interruptores. Novo painel **Lucro e prejuízo realizados** (BGeometrics pelo robô): 24 h, 7 d e 30 d de lucro, prejuízo, saldo e lucro ÷ prejuízo; filtros todos / longo prazo (≥155 dias) / curto prazo (<155 dias), barras de 1 dia, 1 semana, 2 semanas ou 1 mês e o preço do BTC no eixo da direita.
- **Explicações "O que é / Como ler"** com cores: números em destaque, palavras de fundo/compra em verde e de topo/venda em vermelho.
- **Dashboard:** os cards de moedas preenchem a linha inteira; **Força relativa (RSI 14)** redesenhada (zonas coloridas, seta de subida/queda, botão "Trocar moeda" visível) e, ao clicar, gráfico de velas com o RSI embaixo (1h, 4h, 1D, 1S) e as marcas de entrada nas zonas extremas; **Retornos mensais** de qualquer moeda (Binance desde a listagem; fora da Binance, último ano pelo CoinGecko), com cores fortes em 4 níveis e a linha "meses de alta".
- **Eventos do mercado (página nova no menu):** próximo grande evento com contagem regressiva e a reação média do BTC nas últimas divulgações; semana em 7 colunas; filtros (juros, inflação, emprego, atividade, cripto · EUA, Brasil); **vencimento de opções** (Deribit: valor em aberto de BTC e ETH, put/call e preço de dor máxima); **ajuste de dificuldade** e **halving** (mempool.space); lista dos próximos 30 dias; **histórico real** de cada indicador (previsto × divulgado, TradingView pelo robô) com quanto o BTC andou 1 h, 4 h e 24 h depois; botões **Google Agenda** e **arquivo .ics** (um evento ou todos os filtrados).
- **Portfolio Vault:** mapa de acumulação com **todos os ativos** (lista ao lado da rosca, valor e fatia de cada um; fatias mínimas agrupadas só no desenho); **Desempenho por aporte** em tabela colorida (pago, vale hoje, resultado, variação com barra; ordenar por maiores altas, quedas, recentes ou valores); **Histórico de lançamentos** organizado (agrupado por mês com totais, cabeçalho fixo, ordenar por data, ativo ou valor, sempre na moeda escolhida); gráfico do ativo em **velas**.
- **Tokenomics:** "Preço no último ano" em linha ou **velas**, períodos 1M/3M/6M/1A, legenda do dia apontado (abertura, máxima, mínima, fechamento) e máxima/mínima do ano.
- **Burn, Baby, Burn passa a ser PRO** (visitante vê o convite do teste grátis); cartões coloridos e rendimento por ano com cor pela intensidade.
- **Baleias:** faixas por tamanho de carteira **ao vivo** pela BGeometrics (o BitInfoCharts bloqueia o robô desde 19/10), com quanto cada faixa acumulou ou distribuiu em 30 dias; a lista dos 100 maiores mostra a data dela e, depois de 21 dias sem leitura, só o link da fonte.
- **Painel do administrador:** botão **Ações** em cada usuário — renovar PRO mensal, trimestral ou anual (soma a partir do vencimento atual, mostrando a nova data), dar ou tirar dias de PRO ou de teste, mudar para gratuito, desativar/reativar (com confirmação), senha temporária e copiar e-mail; filtros Todos / PRO / Em teste / Vencem em 7 dias / Vencidos / Gratuitos / Desativados e "faltam X dias" colorido.
- **Robô:** lucro e prejuízo realizados (todos, LTH e STH), faixas de baleias da BGeometrics (a cada 3 dias) e histórico de 2 anos dos indicadores de alto impacto dos EUA e do Brasil (`calhist.json`, semanal) — com teto de 5 pedidos à BGeometrics por execução. Se o GitHub recusar o envio dos arquivos com erro dele mesmo (como em 04/11), o robô tenta de novo até 3 vezes.

## 3.4.2 — 29/10/2026 · Manutenção: bancos ativos e robô mais firme (publicada na raiz)
- **Banco do Meu Caixa:** o Supabase tinha pausado o projeto `meu-caixa-br` por falta de uso (o app Meu Caixa ficava sem login, sincronização e robô do WhatsApp). Ele voltou a ficar ativo em 29/10 e, a partir de agora, o robô de dados do NEXUS também o mantém ativo a cada execução (função de saúde do Meu Caixa, sem chave). O Painel do administrador mostra "Banco do Meu Caixa ativo" e avisa, com o link do painel, se ele parar de responder.
- **Outros apps do dono no Render (LicitaFácil e CREDIX):** os serviços grátis foram suspensos em 26/10 porque o monitor de 5 em 5 min deixava as duas APIs acordadas 24 h e as 750 h do mês acabaram (voltam em 01/11). O robô agora confere a saúde de cada API no máximo a cada ~5 h — o suficiente para os bancos delas não pausarem — e o Painel do administrador mostra a situação de cada uma. Com isso, os monitores de 5 em 5 min podem ser pausados: cada API passa a gastar ~40 h por mês em vez de ~744 h (decisão do dono).
- **Robô — tokens do Wallet Watch:** o CoinGecko grátis respondia "429" (limite de pedidos por minuto) no meio das 6 páginas e a lista não renovava. Agora há pausa maior entre as páginas e, no 429, o robô espera o minuto virar e tenta de novo (até 4 vezes, com teto de 4 min). Se ainda assim falhar, a lista anterior continua valendo.
- **Agenda e Juros:** datas do payroll (relatório de emprego dos EUA) de 2027 e do CPI de novembro e dezembro de 2027, conferidas no calendário oficial do BLS em 29/10 — a lista do payroll acabava em dezembro de 2026.
- **Baleias:** o BitInfoCharts passou a recusar o robô (HTTP 403) desde 19/10. O site continua mostrando a última leitura com a data; nada é inventado.

## 3.4.1 — 23/10/2026 · Conferência dos lançamentos do Vault (publicada na raiz)
- **Aviso no topo do Vault** (antes do patrimônio) quando um lançamento tem preço diferente do mercado no dia — porque isso muda o preço médio, o patrimônio e o resultado. Mostra a faixa do dia (mínima e máxima na Binance) e o motivo provável.
- **Reconhece o lançamento gravado com o preço do momento do cadastro** (a versão antiga do formulário trocava o valor digitado pelo preço daquela hora): compara com o preço da moeda na hora em que o lançamento foi cadastrado — inclusive quando fica só um pouco fora da faixa do dia.
- **"Usar o fechamento do dia":** preenche o valor com quantidade × fechamento do dia (em reais, pelo dólar do dia) e anota na observação que é estimativa; nada muda sem você salvar. "Corrigir" continua abrindo o lançamento para conferir com o extrato.
- **Carteira do dono conferida:** 3 erros de digitação (BTC 01/02, ENA 05/08 e ENA 28/08) e 23 compras de BTC e ETH gravadas com o preço da hora do cadastro (16/10) foram corrigidos no banco com a autorização do dono; o valor antigo e o aviso "valor estimado pelo fechamento do dia" ficaram na observação de cada um.
- Dados de teste do Vault realistas (quem aporta pouco e sempre) e conta independente nos testes: preço médio, lucro de cada venda, vendas por mês, posição em 31/12 e a comparação conferidos por fora.

## 3.4.0 — 22/10/2026 · Portfolio Vault ampliado (publicada na raiz)
- **Lançamentos sem limite:** o Vault lê os aportes de 1000 em 1000 (o servidor entrega no máximo 1000 por vez; antes, quem passasse disso via só parte e o preço médio saía errado). Vale também para "Baixar meus dados" (Configurações). Testado com 2.500 lançamentos.
- **E se fosse em outro investimento?** Os mesmos valores, nas mesmas datas das suas compras e vendas, aplicados no **CDI** (100%), no **dólar**, em **Bitcoin**, no **Ibovespa** e no **S&P 500** (em reais): gráfico, valor de hoje, resultado, % sobre o aplicado e **taxa ao ano (TIR)**. Simulação com dados históricos reais (Banco Central, Binance, Yahoo pelo robô), marcada como "modelo"; não inclui imposto nem taxas desses investimentos.
- **Apoio para o Imposto de Renda:** por ano, vendas por mês (total vendido e lucro ou prejuízo pelo custo médio, já com as taxas) e o que você tinha em 31/12 (quantidade, custo de aquisição em reais e onde comprou), com **CSV** para o contador. O NEXUS HUB não calcula imposto.
- **Resultado por moeda** (em aberto + realizado, em barras), **compras e vendas por mês** (12 meses, 24 meses ou tudo — por ano quando o período é longo) e **onde você comprou** (por corretora).
- **Histórico com filtros:** compras/vendas, moeda, corretora e ano, além da busca, com os totais do que está filtrado.
- **Gráfico do ativo** com muitos lançamentos junta os pontos por semana ou por mês (sem poluir); eixo dos gráficos em reais sem casas desnecessárias.
- **Evolução do patrimônio:** calculada nas duas moedas de uma vez (trocar R$/US$ ou o período não recalcula); moeda sem preço em parte do período (o CoinGecko grátis só tem 1 ano) fica fora do valor e do custo nesses dias, com aviso — antes, ela apagava o gráfico inteiro nesse trecho. Cotação nova não redesenha filtros nem tabelas.
- **Robô:** `bench.json` com 10 anos de Ibovespa e S&P 500 (renova a cada ~12 h).
- Números grandes do Vault não quebram mais no meio.

## 3.3.1 — 22/10/2026
- **Agendador do robô (Painel do administrador):** o GitHub está rodando o robô de dados só de 6 a 8 vezes por dia (deveria ser a cada 20 min), e cotas de ETFs, bolsas e notícias podiam ficar horas paradas. Novo agendador no próprio banco (Supabase pg_cron + pg_net) pede uma execução ao GitHub a cada 20 min com um token que o dono cola no painel — guardado criptografado no Vault do Supabase, nunca mostrado de novo e fora do código do site. O painel mostra se o token está salvo, o agendamento, o último pedido e a resposta do GitHub em português (token vencido, sem permissão, sem acesso ao repositório…), com "Testar agora" e o passo a passo para criar o token. Instalação no banco: `dev/supabase/migrations/03_agendador_robo.sql` (o painel explica como aplicar pelo SQL Editor; sem ela, nada muda).
- **Robô mais gentil com as fontes:** patrimônio dos ETFs e valor de mercado das mineradoras são lidos no máximo a cada 2 h e o ranking mundial a cada 1 h (as cotações continuam a cada execução); `status.json` registra como a execução começou (agendamento do GitHub ou pedido).
- **Painel do administrador:** nomes claros para todas as tarefas do robô (patrimônio dos ETFs, mineradoras, Bitcoin Lab, recompra e queima, baleias, tokens do Wallet Watch) e o que foi reaproveitado de uma leitura recente.

## 3.3.0 — 22/10/2026 (publicada na raiz)
- **Novo: Wallet Watch (grátis, menu Sua conta) — acompanhe qualquer carteira só pelo endereço público.** Cole o endereço e a rede é reconhecida sozinha:
  - **Bitcoin:** endereço (legado, SegWit, Taproot) ou a **xpub/ypub/zpub** da Ledger, Trezor, Electrum, Sparrow — os endereços da conta são derivados aqui no navegador (recebimento e troco, até 20 seguidos sem uso) e, na "xpub" genérica, o tipo usado é descoberto sozinho.
  - **Ethereum e 18 redes compatíveis** (BNB Chain, Base, Arbitrum, Optimism, Polygon, Avalanche, HyperEVM, Linea, zkSync, Scroll, Unichain, Sonic, Berachain, Gnosis, Mantle, Celo, Cronos, Blast) com moeda nativa e tokens reconhecidos; **Hyperliquid** (saldo à vista, conta de perpétuos e HYPE em stake); nomes **.eth** (ENS).
  - **Solana** (SOL e tokens SPL), **Tron** (TRX, TRX em stake e USDT), **TON** (TON e jettons verificados), **Litecoin**, **Dogecoin** e **XRP**.
  - **Segurança:** só leitura (sem conectar carteira nem assinar nada). Frase-semente, chave privada (hex, WIF, xprv, Solana) ou arquivo de chave colados são **bloqueados e apagados na hora**, sem salvar nem enviar. Tokens desconhecidos (golpes de "airdrop") são ignorados: só entram moedas da lista das ~1.500 maiores e tokens verificados pela Jupiter/TonAPI. A lista de endereços fica **só no seu navegador**; o saldo é lido direto nas fontes públicas de cada rede.
  - **Vários portfólios** (Principal, Ledger, Família…), total em R$ ou US$, variação de 24 h, composição (Bitcoin, Ethereum, dólar digital, outras), alocação por ativo e por rede, ativos somados de todas as carteiras (com o detalhe de onde cada um está), cartões das carteiras com fonte e hora da leitura, movimentos (BTC, LTC, DOGE e mudanças de saldo detectadas nas demais redes), evolução registrada pelo navegador, modo privado (esconder valores), baixar e importar a lista. Se uma fonte falha, fica a última leitura com o horário.
  - Atualiza sozinho a cada 5 min com a página aberta; preços das principais moedas em tempo real (Binance), os demais pela DefiLlama/CoinGecko, Jupiter, TonAPI e Hyperliquid.
- **Robô:** lista de tokens reconhecidos por rede (`tokens.json`: ~2.500 contratos das 1.500 maiores moedas, com casas decimais), renovada a cada ~20 h; série diária da recompra pelo dia UTC de cada ponto.
- **Termos e Política de privacidade** atualizados (Wallet Watch; versão de 22/10/2026); **página de apresentação** com o Wallet Watch e o Burn, Baby, Burn.
- "Restaurar preferências" (Configurações) não apaga as carteiras do Wallet Watch.
- **Robô — patrimônio dos ETFs voltou:** a página do companiesmarketcap passou a mostrar o "$" separado do número e a leitura vinha vazia; agora usa o valor exato da tabela (conferido com as listas reais: 32 ETFs de bitcoin, 17 de ether, 99 de cripto).
- **Baleias:** quando a BitInfoCharts bloqueia o robô (proteção contra robôs), a página mostra a última lista lida com a data dela e o aviso, em vez de sumir.

## 3.2.0 — 22/10/2026 (correções pedidas pelo dono)
- **Portfolio Vault — preço médio e vendas corrigidos na origem:** o campo numérico do navegador lia "1.432,17" como 1,43217 (o ponto virava vírgula e o resto era cortado) e a roda do mouse mudava o valor sem você perceber. Agora os campos aceitam o jeito brasileiro e o americano ("1.432,17", "1432,17", "1,432.17", "0,005"), mostram embaixo como o número foi entendido e avisam quando "1.432" pode ser ambíguo.
- **Formulário de aporte à prova de perda:** clicar fora, apertar Esc ou Enter (ao escolher a corretora na lista) não fecha nem salva mais; trocar de moeda e cancelar volta com tudo preenchido; se a janela fechar pelo X, "Registrar aporte" reabre com o rascunho. Novo campo **preço por unidade** (preencha ele ou o total; o outro é calculado).
- **Conferência com o mercado do dia:** o formulário mostra a faixa de preço da moeda na data do aporte (Binance/CoinGecko, em reais pelo dólar PTAX do dia) e avisa quando o preço por unidade está fora — com o botão "Corrigir" quando é erro de casa decimal (×1000). Lançamentos já gravados com esse erro aparecem num quadro "preço muito diferente do mercado", com a correção sugerida (nada muda sem você salvar).
- **Posições:** colunas de resultado em aberto e **realizado** por moeda, posição encerrada indicada, aviso de venda acima do saldo; no mesmo dia, a compra é contada antes da venda. Valor convertido guarda mais casas (aportes pequenos não distorcem o preço médio).
- **Gráfico do ativo no Vault:** preço na moeda escolhida (R$ pelo PTAX de cada dia), pontos de compra/venda com tamanho pelo valor, linha em degraus do seu preço médio ao longo do tempo e dica ao passar o mouse com os aportes do dia.
- **Gráfico (velas):** mira livre como nas corretoras (o preço segue o mouse dentro ou fora da vela), arrastar para cima/baixo move o preço (botão Auto volta ao automático; dois cliques no eixo também), escala log, botão "Recentes", velas antigas carregam ao voltar no tempo. **Médias à sua escolha:** cada média é um quadro onde você digita o período (com sugestões), troca MM ↔ MME, remove no ×, e o botão **+ Média** adiciona outra (até 8). **RSI 14** em painel próprio, sincronizado. Bollinger virou opcional. Legenda com Abertura/Máxima/Mínima/Fechamento coloridos (azul, verde, vermelho e a cor da vela) e volume; preço e máxima/mínima de 24 h também em reais.
- **Notícias sem "&nbsp;":** textos dos feeds com códigos HTML (inclusive codificados duas vezes, como no Google Notícias) são limpos no robô e no site; o resumo que só repetia o título + nome do veículo some; rodapés automáticos ("Fonte: …", "O post … apareceu primeiro em …") saem; a mesma manchete do mesmo veículo aparece uma vez só. Vale também para Geopolítica.
- **Índices e câmbio:** cards refeitos (o selo da fonte fica sempre dentro do card); **valores em reais** no ouro e na prata (onça e grama), PAXG, petróleo, gás e cobre (por unidade), EUR/USD e nas bolsas (S&P, Nasdaq, Dow, DAX, Euro Stoxx, FTSE, Nikkei, Hang Seng "em reais", como o IVVB11); novas moedas: iene, yuan, franco suíço, dólares canadense e australiano e peso argentino. Top 100 mostra o preço em reais embaixo do dólar.
- **Dashboard — RSI:** clique na moeda para trocar (padrão BTC e ETH; qualquer moeda da lista da Binance), com o valor certo da moeda escolhida.
- **ETFs por moeda:** Bitcoin, Ethereum, Solana, XRP, Dogecoin, Chainlink, Litecoin, Hedera, Polkadot, NEAR, Hyperliquid, BNB, TRON, Zcash e a cesta da Hashdex (EUA e B3 juntos, com a bolsa indicada); resumo (fundos, patrimônio somado, negociado hoje, preço da moeda em US$ e R$), **pilha e barras de quem guarda mais** (patrimônio, companiesmarketcap) ou de quem negociou mais no dia, cota em reais e **cota de qualquer dia** do último ano (com a variação desde então).
- **On-chain — blocos interativos:** clique em qualquer bloco (da fila ou minerado) para ver os detalhes: minerador, transações, quanto o bloco está cheio, taxa mediana e média, recompensa, subsídio e taxas em BTC/US$/R$, faixa de taxas em barras, hash e link; nos da fila, quanto pagar para entrar e o custo de uma transação comum. Bloco novo entra com animação.
- **On-chain — maiores empresas de mineração:** MARA, IREN, Core Scientific, Riot, CleanSpark, Cipher, Hut 8, TeraWulf, Bitdeer, Bitfarms e outras, com cotação (US$ e R$), variação do dia, valor de mercado e **relevância** (fatia do valor de mercado do grupo, com selo Gigante/Grande/Média/Menor).
- **Burn, Baby, Burn:** novos rankings **quem mais queima** e **quem mais recompra** no período escolhido.
- **Robô:** cotas de 1 ano dos ETFs (`etfhist.json`), patrimônio dos ETFs e mineradoras em `markets.json`, notícias limpas.
- **Revisão extra (antes de publicar):** no celular o gráfico não prende mais a rolagem da página; a fila de blocos abre centrada no "agora"; preço médio também na outra moeda (US$/R$); apagar e redigitar o preço por unidade não é sobrescrito; "1,000" também é avisado como ambíguo; o quadro de lançamentos suspeitos não some ao voltar à página; rascunho do aporte é apagado ao trocar de conta; quando a vela fecha, o gráfico busca só a vela nova (mantém o histórico carregado e não recarrega em loop); gráfico do Vault não quebra com moedas do CoinGecko (ponto duplicado do dia); linha do preço médio some enquanto a posição está zerada; rankings de queima/recompra não dependem da busca da tabela; o robô mantém o histórico de um ETF que falhar numa execução.

## 3.1.0 — 16/10/2026 (em andamento)
- **Faixa do topo rolando de novo**, agora com os destaques do dia: maiores altas e baixas das 100 maiores criptomoedas (sem stablecoins), além de BTC, ETH, SOL, BNB, XRP, dólar, ouro e prata. Ela parava no Windows com os "efeitos de animação" desligados; agora só para se você desligar em Configurações › Aparência.
- **Dashboard sem o mapa de calor**; maiores altas e baixas passam a usar o Top 100.
- **Menu com ícones coloridos** (cada página com a sua cor; a atual fica preenchida) e **letras maiores dentro dos quadros**.
- **Menu inteiro sem rolar em qualquer altura de tela de computador**: a altura dos itens é calculada pelo espaço disponível.
- **Robô de dados:** histórico on-chain do BTC, recompra e queima por token, 100 maiores endereços de BTC e geopolítica de 7 dias (acumula entre execuções, só veículos reconhecidos, acentos corrigidos); segunda grade de horários para cobrir quando o GitHub pula execuções.
- **Banco:** permissões extras aplicadas (visitante sem login só chama o sinal de vida).
- **Suporte pelo WhatsApp (22) 99105-3813** (o mesmo do Meu Caixa): em "Esqueci a senha" (com mensagem pronta), em Configurações › Sobre, nos Termos e na Política de privacidade.
- **Bitcoin Lab (PRO) refeito:**
  - **Sinais do ciclo:** 11 sinais de fundo (acumulação) e 10 de topo (distribuição) lidos agora — MVRV, STH/LTH MVRV, Mayer Multiple, 200W SMA, média de 2 anos, Puell, LTH-SOPR, AVIV, Hash Ribbons, Fear & Greed, MVRV Z-Score, Pi Cycle, Terminal Price — cada um com limiar, estado (ativo, extremo, perto, inativo), preço-gatilho, fonte e data. Resumo "X/11" com o território (baixo risco, acumulação, aquecido, risco alto) e a posição no ciclo.
  - **Gráfico novo:** lista de 40 indicadores ao lado do gráfico, com busca pelo nome e categorias (médias, valor on-chain, detentores, mineração, rede e corretoras, sentimento); cada indicador mostra o valor de hoje e a leitura. Os de preço viram linhas sobre o preço; os demais abrem painéis embaixo, sincronizados (até 4).
  - **Modo "Níveis de sinal":** linhas tracejadas nos preços que ativariam cada sinal de fundo ou de topo, com a tabela de distâncias.
  - **Controle do gráfico:** arrastar, roda do mouse/pinça para zoom, botões de aproximar/afastar/voltar, períodos 6M a "Tudo" (desde 2010), escala log, alça para mudar a altura e tela cheia (Esc sai).
  - **Janela de cada indicador:** o que é, como ler, fonte e data, sinais ligados e tabela de máximos e mínimos por ciclo de halving.
  - **Nomes como o mercado usa** (Realized Price, MVRV Z-Score, Mayer Multiple, 200W SMA, Pi Cycle Top, NUPL, SOPR, Puell Multiple, Hash Ribbons…), com a explicação em português.
  - Dados: histórico diário do robô (Coin Metrics desde 2010, BGeometrics e alternative.me); se o robô atrasar, a Coin Metrics é lida direto.
- **Robô:** endereços com saldo (Coin Metrics) e histórico da BGeometrics que cresce a cada dia (o plano grátis só entrega 4 anos).
- **On-chain BTC reorganizado e mais completo:**
  - **Blocos: fila e minerados** (estilo mempool.space): os próximos blocos montados com as transações que esperam (taxa mediana e faixa) e os últimos minerados (transações, tamanho, pool e há quanto tempo), mais o total pago aos mineradores nas últimas 24 h e a fatia das taxas.
  - **Halving e oferta** com inflação anual pela regra do protocolo e o progresso do ciclo; **taxas** em sat/vB, dólar e real.
  - **Termômetro do ciclo:** MVRV, MVRV Z-Score, NUPL, Mayer Multiple, Puell, STH MVRV, AVIV e Pi Cycle, cada um numa barra da zona de fundo à de topo.
  - **Custo médio de cada grupo:** o preço comparado ao Realized Price, STH/LTH Realized Price, True Market Mean, 200D/200W SMA, CVDD e Terminal Price.
  - **Corretoras e uso da rede:** BTC nas corretoras, fluxo líquido de 7 dias, endereços ativos e transações, com gráfico do último ano.
  - **Mineração:** hashrate e dificuldade do último ano e as pools da última semana.
- **Nova página "Burn, Baby, Burn"** (menu Análise): se o protocolo ganha, o token ganha? Quanto cada protocolo usou para recomprar, queimar ou repassar ao próprio token — no último dia completo (UTC), 7, 30 e 90 dias e 1 ano —, com mecanismo (recompra → queima, queima, recompra e guarda, repasse aos detentores), tokens (≈ pelo preço de hoje), valor em dólar e média por dia, variação contra o período anterior, % do valor de mercado e do FDV por ano e por semana, e o gráfico dos últimos 90 dias. Filtros por mecanismo, busca, ordenação, ranking de quem mais devolve e do maior rendimento, e janela de cada token com o gráfico diário de 200 dias, 1 ano e total, dias para devolver 1% do valor de mercado e a metodologia da fonte. Fonte: DefiLlama (receita repassada aos detentores), atualizada pelo robô; o dia de hoje, que chega pela metade, fica de fora.
- **Robô (recompras):** inclui SKY e ASTER; HYPE conta como recompra e queima (votação dos validadores do Hyperliquid, dez/2025); queimas que já acabaram não contam. **Todas as moedas que se enquadram** (com token negociável e recompra, queima ou repasse nos últimos 60 dias) entram, inclusive as pequenas, e as que a DefiLlama passar a acompanhar aparecem sozinhas, com o selo "novo" nos primeiros 30 dias. A tabela mostra as 40 maiores e o botão "Mostrar todos".
- **Geopolítica e conflitos refeito (base: Projeto X):**
  - **Agora em cada frente:** Oriente Médio, Rússia e Ucrânia, rotas e energia (Ormuz, Mar Vermelho), China e Ásia, comércio e sanções — quantas notícias em 24 h e em 7 dias, a manchete principal e o atalho para a linha do tempo daquela frente.
  - **Linha do tempo de 7 dias** (antes só apareciam ~2 dias): por dia, no horário de Brasília, com 12 notícias por dia e "ver todas".
  - **Força de cada notícia:** "confirmada · N veículos" (a mesma história em 2 ou mais veículos), "em desenvolvimento · 1 veículo" e "versão de uma das partes" (quando a manchete atribui a informação a um dos lados: "Irã diz…", "Rússia afirma…"). A mesma história em vários veículos vira uma só, com "+N fontes".
  - **Internacional** separado (política e sociedade sem conflito armado), filtros "só confirmadas" e "só em português", e a lista de fontes e regras (só veículos reconhecidos; perfis anônimos ficam de fora).
  - Se o robô atrasar, as manchetes de Mundo são lidas direto das fontes (com aviso).
- **Baleias e tesourarias refeito:** resumo de quem guarda os bitcoins (baleias, 100 maiores endereços, corretoras, empresas); quanto cada tamanho de carteira guarda (camarões a megabaleias, com a barra da fatia de todas as moedas e as 12 faixas detalhadas); os 100 maiores endereços com dono conhecido, filtros (corretoras, outros donos, sem dono conhecido), última saída e entrada e o selo "parado"; empresas com BTC/ETH no caixa com barras.
- **Tokenomics (PRO) mais completo:** atalhos para as moedas mais buscadas; gráfico de preço de 1 ano com a linha do topo histórico, retorno de 30, 90 e 365 dias e máxima/mínima do ano; rosca da oferta (em circulação, ainda bloqueada, nunca emitida); bloco "Burn, Baby, Burn" da moeda (recompra e queima de 1 dia a 1 ano, com gráfico); receita mês a mês dos últimos 12 meses (taxas, receita do protocolo e repasse aos detentores). Abre no Hyperliquid quando nenhuma moeda foi escolhida.

## 3.0.1 — 15/10/2026
- **Banco de dados sempre ativo:** o plano grátis do Supabase pausa o projeto depois de ~7 dias sem uso (login e Vault parariam). O robô de dados agora faz uma consulta mínima a cada execução e, como reforço, cada navegador que abre o site faz no máximo uma por dia (anônima, sem dado pessoal; política de privacidade atualizada). O Painel do administrador mostra se o banco respondeu, com o caminho para reativar caso ele pause.
- **Painel do administrador:** status do robô com nomes claros (Notícias, Agenda econômica, Bolsas e índices…).
- **Menu inteiro sem rolar em notebooks:** em telas baixas (1366×768, 1920×1080 com zoom de 125%, 1280×720) o menu fica mais compacto e cabe por completo, inclusive com o Painel do administrador. Medido por `dev/check-menu.mjs`.
- **Medo e ganância:** no painel estreito, os 7 dias mostram data e número (o nome aparece ao passar o mouse), sem palavras cortadas.
- **Contraste:** cores de alta/queda, selos (ao vivo, referência, modelo, atrasado) e o índice de medo e ganância agora passam do mínimo de legibilidade (4,5:1) em todos os temas — antes o tema claro tinha selos fracos.
- **Permissões extras (migração 02, aplicada pelo dono):** visitante sem login só consegue chamar o sinal de vida do banco; resolve os avisos do Security Advisor do Supabase.

## 3.0.0 — 15/10/2026
Reconstrução completa do NEXUS HUB.

- **Dados reais em tudo:** cada painel mostra a fonte e a hora da leitura; sem número fixo disfarçado. Quando uma fonte cai, aparece o último valor válido com o horário, ou "—".
- **Menu:** Dashboard em primeiro, grupos Mercado, Análise, Macro e eventos, Notícias e Sua conta; o menu não fica mais escondido atrás do cabeçalho.
- **Dashboard:** cards editáveis de qualquer moeda (trocar, mover, remover, adicionar), mercado total, dominância com variação de 24 h, stablecoins, DeFi, medo e ganância com 7 dias, RSI do BTC e do ETH, mapa de calor próprio, maiores altas e baixas, em alta, próximos eventos e retornos mensais em UTC com o mês atual ao vivo.
- **Moedas paradas** (pares suspensos na Binance) saem sozinhas da lista; nenhum preço congelado.
- **On-chain:** rede ao vivo, halving e oferta pela altura do bloco, MVRV e preço realizado (Coin Metrics), Mayer, média de 200 semanas, Pi Cycle, CVDD e MVRV de curto prazo.
- **Bitcoin Lab (PRO):** gráfico de ciclo desde 2012 com indicadores reais e posição no ciclo (modelo explicado).
- **Tokenomics (PRO):** oferta, diluição, distância do topo, receita e repasse aos detentores (DefiLlama), incidentes de segurança e notícias da moeda.
- **Juros:** Fed e Copom ao vivo; resultado das últimas reuniões calculado pelos dados oficiais; contagem regressiva; apostas do Polymarket para o Fed.
- **Agenda econômica:** estilo investing.com (hora, país, impacto, atual, previsão, anterior), com calendários oficiais, IBGE ao vivo e o calendário global do robô; o que passou sai sozinho.
- **Notícias em português** (e as principais de cripto em inglês) atualizando a cada 5 min; linha do tempo de geopolítica por conflito.
- **Portfolio Vault na nuvem:** login real, sincroniza PC e celular, compra e venda com custo médio, resultado realizado e em aberto, evolução do patrimônio em R$ ou US$ (dólar PTAX do dia), gráfico com marcações, exportar CSV/JSON, importar, e importação da versão antiga.
- **Planos:** checkout PagBank + "Já paguei"; ativação pelo Painel do administrador.
- **Baixar o app:** instala no Android, iPhone e computador, igual ao Meu Caixa.
- **Segurança e privacidade:** senha do admin removida do código público, CSP com hash, bibliotecas com integridade (SRI), regras de acesso no banco, política de privacidade e termos (LGPD), exclusão de conta pelo próprio usuário.
- **Robô de dados** no GitHub Actions a cada ~20 min, com status no painel do administrador.
