/* Modo "Iniciar ligações": um lead por vez, tempo contado e registro direto no CRM */
(() => {
const N = "cartoes-1", G = window.CG, MIN = 6e4, H = 36e5, DIA = 864e5;
const { $, esc, txt, D, IC } = G, eu = () => (window.EU && EU.nome) || "", sb = () => window.__SB__;
const guarda = { ler(k, p) { try { return JSON.parse(localStorage.getItem("lig_" + k + "_" + ((window.EU && EU.id) || ""))) ?? p } catch (e) { return p } }, por(k, v) { try { localStorage.setItem("lig_" + k + "_" + ((window.EU && EU.id) || ""), JSON.stringify(v)) } catch (e) {} } };
const semBanco = e => /PGRST20[25]|42P01|42883|schema cache|does not exist|Could not find/i.test((e && (e.code + " " + e.message)) || "");
const rel = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), z = n => String(n).padStart(2, "0"); return h ? h + ":" + z(m) + ":" + z(s % 60) : z(m) + ":" + z(s % 60) };
const dur = s => { const m = Math.round((s || 0) / 60); return m < 60 ? m + " min" : Math.floor(m / 60) + "h" + String(m % 60).padStart(2, "0") };
const z2 = n => String(n).padStart(2, "0"), dLoc = d => d.getFullYear() + "-" + z2(d.getMonth() + 1) + "-" + z2(d.getDate()), hLoc = d => z2(d.getHours()) + ":" + z2(d.getMinutes());
const prim = l => (G.quem(l).split(/[ (\/,]/)[0] || "").replace(/[^\p{L}'-]/gu, "");
const corta = (t, n) => { t = txt(t).replace(/\s+/g, " ").trim(); if (t.length <= n) return t; const c = t.slice(0, n), p = Math.max(c.lastIndexOf(". "), c.lastIndexOf("; ")); return p > n * .5 ? c.slice(0, p + 1) : c.slice(0, c.lastIndexOf(" ")) + "…" };
const temValor = v => v != null && v !== "" && !/a confirmar|a identificar|não informad/i.test(String(v));

let S = null, ocup = [], semTabela = false, tique = 0;
const cx = document.createElement("div"); cx.id = "lm"; cx.hidden = true; cx.setAttribute("role", "dialog"); cx.setAttribute("aria-label", "Iniciar ligações"); document.body.append(cx);
const vib = n => { try { navigator.vibrate && navigator.vibrate(n) } catch (e) {} };

/* ---------- filas ---------- */
const meu = l => txt(l.quemLiga || G.vend(l)).toLowerCase().startsWith(eu().slice(0, 4).toLowerCase());
const ligou = l => Array.isArray(l.ligacoes) && l.ligacoes.some(g => /Liga/.test(g.tipo || ""));
function filas() {
  const ls = G.L.filter(l => G.marcaDe(l) === G.marca && /^55\d{2}(9\d{8}|[2-9]\d{7})$/.test(G.digits(l.phone)) && !G.foraDaFila(l));
  const ord = a => a.sort((x, y) => x[1][0] - y[1][0] || G.tierN(x[0]) - G.tierN(y[0]) || G.nCrit(y[0]) - G.nCrit(x[0])).map(x => x[0].id);
  const dia = ls.map(l => [l, G.prioLig(l)]).filter(x => x[1]), nd = new Set(dia.map(x => x[0].id));
  const so = ls.filter(l => l.soLigacao && !nd.has(l.id) && !ligou(l) && !["fechado", "perdido"].includes(G.fase(l))).sort((a, b) => (a.loteOrdem || 1e4) - (b.loteOrdem || 1e4)).map(l => l.id);
  const nunca = G.marca === "pump" ? ls.filter(l => !nd.has(l.id) && !l.soLigacao && !ligou(l) && !G.ints(l).length && ["prospeccao", "novo", ""].includes(G.fase(l) || "")).map(l => l.id) : [];
  const m = dia.filter(x => meu(x[0]));
  return [
    { k: "meus", n: "Meus leads", d: "Quem está com você, por prioridade", ids: ord(m), some: !m.length || m.length === dia.length },
    { k: "dia", n: "Fila do dia", d: "Retornos combinados, quem faltou e quem está pronto", ids: ord(dia) },
    { k: "so", n: "Lista só de ligação", d: "Primeiro contato por telefone, sem WhatsApp antes", ids: so, some: !so.length },
    { k: "nunca", n: "Nunca contatados", d: "Primeira ligação para quem ainda não falou com a gente", ids: nunca, some: !nunca.length },
  ].filter(f => !f.some);
}

/* ---------- tempo ---------- */
const seg = () => S ? S.acum + (S.desde ? (Date.now() - S.desde) / 1000 : 0) : 0;
function mexeu() { if (!S || !S.desde) return; const g = Date.now() - S.toque; if (g > 15 * MIN && !S.perguntando) return perguntarPausa(g); if (!S.perguntando) S.toque = Date.now() }
function pausar(on) { if (!S) return; if (on && S.desde) { S.acum = seg(); S.desde = 0 } else if (!on && !S.desde) { S.desde = S.toque = Date.now() } salvarSessao(true); pintarTopo() }
function perguntarPausa(g) {
  S.perguntando = true; const f = folha(`<header><div><h2>Você estava em ligação?</h2><p>A tela ficou ${Math.round(g / MIN)} minutos sem uso.</p></div></header><div class="cp"></div><footer><button class="lgo s" style="flex:1" data-r="n">Não, descontar</button><button class="gd" data-r="s">Sim, contar</button></footer>`, true);
  f.onclick = e => { const b = e.target.closest("[data-r]"); if (!b) return; if (b.dataset.r === "n") { S.acum = Math.max(0, seg() - g / 1000); S.desde = Date.now() } S.toque = Date.now(); S.perguntando = false; f.remove(); salvarSessao(true) };
}
function salvarLocal() { if (S && !S.treino) guarda.por("sessao", { id: S.id, acum: seg(), sinal: S.toque || Date.now(), n: S.n, marca: S.marca, fila: S.fila, vistos: S.vistos }) }
let ultEnvio = 0;
async function salvarSessao(ja, fim) {
  if (!S || S.treino) return; salvarLocal(); if (!S.id || semTabela || (!ja && Date.now() - ultEnvio < 30000)) return; ultEnvio = Date.now();
  const up = { segundos: Math.round(seg()), feitas: S.n.f, atenderam: S.n.a, nao_atenderam: S.n.x, agendadas: S.n.c, puladas: S.n.p }; if (fim) up.fim = new Date().toISOString();
  try { await sb().from("ligacao_sessoes").update(up).eq("id", S.id) } catch (e) {}
}
async function abrirSessao() {
  try { const { data, error } = await sb().from("ligacao_sessoes").insert({ marca: S.marca, fila: S.fila }).select("id").single(); if (error) throw error; if (S) { S.id = data.id; salvarLocal() } } catch (e) { if (semBanco(e)) semTabela = true }
}
async function fecharAntiga(o) { guarda.por("sessao", null); if (o && o.id) try { await sb().from("ligacao_sessoes").update({ segundos: Math.round(o.acum), feitas: o.n.f, atenderam: o.n.a, nao_atenderam: o.n.x, agendadas: o.n.c, puladas: o.n.p, fim: new Date().toISOString() }).eq("id", o.id) } catch (e) {} }

/* ---------- início ---------- */
function abrirModo() {
  window.LIGANDO = true; cx.hidden = false; document.body.classList.add("trava"); try { history.pushState({ lm: 1 }, "") } catch (e) {}
  if (sb()) sb().rpc("horarios_ocupados").then(({ data }) => { if (Array.isArray(data)) ocup = data.map(x => +new Date(x)).filter(Boolean) }, () => {});
  const o = guarda.ler("sessao", null); if (o && o.n && Date.now() - o.sinal < H && o.marca === G.marca) return telaVoltar(o); if (o) fecharAntiga(o); telaInicio();
}
function fecharModo() { clearInterval(tique); S = null; cx.hidden = true; cx.innerHTML = ""; document.querySelectorAll(".lfs").forEach(x => x.remove()); window.LIGANDO = false; document.body.classList.remove("trava"); G.render() }
const topoFechar = `<div class="lb1"><span class="g"></span><button class="lbt" data-l="fechar">Fechar</button></div>`;
function telaVoltar(o) {
  cx.innerHTML = topoFechar + `<div class="lini"><div><h1>Continuar de onde parou?</h1><p>Você tem ${dur(o.acum)} contados e ${o.n.f} ${o.n.f === 1 ? "ligação" : "ligações"} nesta sessão.</p><button class="lgo" data-l="volta">Continuar</button><button class="lgo s" data-l="nova">Começar outra</button></div></div>`;
  cx.querySelector("[data-l=volta]").onclick = () => { const f = filas().find(x => x.k === o.fila) || filas()[0]; comecar(f, false, o) };
  cx.querySelector("[data-l=nova]").onclick = () => { fecharAntiga(o); telaInicio() };
}
function telaInicio() {
  const fs = filas(); let k = (fs.find(f => f.ids.length) || fs[0]).k; const h = new Date().getHours();
  cx.innerHTML = topoFechar + `<div class="lini"><div><h1>${eu() ? "Vamos ligar, " + esc(eu()) + "?" : "Vamos ligar?"}</h1><p>O tempo começa a contar quando você tocar em Começar.</p>
   ${fs.map(f => `<button class="fl" data-f="${f.k}" aria-pressed="${f.k === k}"${f.ids.length ? "" : " disabled"}><span><b>${f.n}</b><small>${f.d}</small></span><em>${f.ids.length}</em></button>`).join("")}
   <button class="lgo" data-l="go"${fs.some(f => f.ids.length) ? "" : " disabled"}>Começar</button><button class="lgo s" data-l="treino">Treinar com leads de exemplo</button></div></div>`;
  cx.onclick = null; cx.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { k = b.dataset.f; cx.querySelectorAll("[data-f]").forEach(x => x.setAttribute("aria-pressed", x === b)) });
  cx.querySelector("[data-l=go]").onclick = () => comecar(fs.find(f => f.k === k));
  cx.querySelector("[data-l=treino]").onclick = () => comecar(null, true);
}
const EX = () => { const g = G.marca === "gtr", at = h => new Date(Date.now() - h * H).toISOString(); return [
  { id: "treino1", company: g ? "Pizzaria do Exemplo" : "Clínica do Exemplo", contact: "Marina", city: "Campinas · SP", phone: "5500000000000", marca: G.marca, segment: g ? "pizzaria" : "odontologia", fase: "ligar", criterios: { decisor: true }, socios: "ela e o marido", dor: g ? "“quarta-feira é muito fraca”" : "“à noite ninguém responde e o paciente some”", interactions: [{ at: at(27), by: "SDR", dir: "out", txt: g ? "qual é o dia mais fraco aí hoje?" : "e quando o paciente chama à noite, como fica?" }, { at: at(26), by: "lead", dir: "in", txt: g ? "Quarta-feira. Pode me ligar amanhã à tarde" : "fica sem resposta até o outro dia. Pode me ligar" }], porqueLigar: { motivo: "Ela pediu a ligação e já contou o problema.", resultado: "Marcar a call de venda." } },
  { id: "treino2", company: g ? "Sushi do Exemplo" : "Ótica do Exemplo", contact: "Rafael", city: "Sorocaba · SP", phone: "5500000000001", marca: G.marca, segment: g ? "japonês" : "ótica", fase: "respondeu", faturamento: "R$ 80 mil/mês", faturamentoDito: 80000, interactions: [{ at: at(72), by: "lead", dir: "in", txt: "tenho interesse sim, me explica melhor" }] }] };
function comecar(f, treino, o) {
  S = { treino: !!treino, marca: G.marca, fila: treino ? "treino" : f.k, ids: [], i: 0, acum: o ? o.acum : 0, desde: Date.now(), toque: Date.now(), n: o ? o.n : { f: 0, a: 0, x: 0, c: 0, p: 0 }, id: o ? o.id : null, vistos: o ? o.vistos || [] : [], lig: 0, ult: null, rasc: {}, ex: treino ? EX() : null };
  S.ids = treino ? S.ex.map(x => x.id) : f.ids.filter(i => !S.vistos.includes(i)); S.total = S.ids.length;
  cx.innerHTML = `${treino ? `<div class="tr">Treino: nada é gravado e o telefone é de mentira</div>` : ""}<div class="lb1"><div><div class="tm" id="ltm">00:00</div><small id="lct"></small></div><span class="g"></span><button class="lbt" id="lps">Pausar</button><button class="lbt" id="lfim">Encerrar</button></div><div class="lpg"><i id="lpg"></i></div>
   <div class="lmb"><div class="dk" id="dk"></div><div class="lside" id="lside"></div></div>
   <div class="lac"><a class="lig" data-a="lig">${IC.ph}<span>Ligar<small>pela operadora</small></span></a><a class="lig wz" data-a="wa" target="gtr_whatsapp" rel="noopener">${IC.wa}<span>Ligar<small>pelo WhatsApp</small></span></a><button class="nao" data-a="nao">Não atendeu</button><button class="sim" data-a="sim">Atendeu</button></div>
   <div class="lac2"><button data-a="pular">Pular</button><button data-a="desfazer" id="ldf" hidden>Desfazer última</button></div>`;
  $("#lps").onclick = () => pausar(!!S.desde); $("#lfim").onclick = encerrar;
  cx.querySelector(".lac").onclick = cx.querySelector(".lac2").onclick = acoes;
  if (!treino && !S.id && !semTabela) abrirSessao(); clearInterval(tique); tique = setInterval(() => { pintarTempo(); salvarSessao() }, 1000); mostrar();
}
function pintarTempo() { const t = $("#ltm"); if (t && S) { t.textContent = rel(seg()); t.classList.toggle("ps", !S.desde) } const c = $("#lct"); if (c && S) c.textContent = !S.desde ? "pausado" : S.lig ? "em ligação há " + rel((Date.now() - S.lig) / 1000) : `${S.n.f} ${S.n.f === 1 ? "ligação" : "ligações"} · ${S.n.c} ${S.n.c === 1 ? "call marcada" : "calls marcadas"}` }
function pintarTopo() { pintarTempo(); const p = $("#lps"); if (p) p.textContent = S.desde ? "Pausar" : "Voltar"; const b = $("#lpg"); if (b) b.style.width = (S.total ? 100 * S.i / S.total : 100) + "%"; const d = $("#ldf"); if (d) d.hidden = !S.ult }
const pega = id => S.treino ? S.ex.find(x => x.id === id) : G.L.find(x => x.id === id);

/* ---------- carta ---------- */
const casa = () => G.marca === "gtr" ? "GTR Foods" : G.marca === "pandora" ? "Pandora AI" : "Pump";
function abertura(l) {
  const n = prim(l), me = eu() || "Gustavo", m = txt(l.notes).match(/Abertura:\s*["“]([^"”]{20,320})["”]/); if (m) return m[1].replace(/aqui é o Gustavo/i, "aqui é o " + me);
  const eq = G.marca !== "gtr" && me !== "Gustavo" && G.ints(l).length ? `Aqui é o ${me}, trabalho com o Gustavo na ${casa()}.` : `Aqui é o ${me}, da ${casa()}.`, oi = `Oi${n ? ", " + n : ""}! ${eq} `;
  if (G.D(l.retornoLigacaoEm)) return oi + "Combinamos de falar hoje. Pode falar agora?";
  if (l.noShow || G.fase(l) === "no_show") return oi + "A gente tinha uma conversa marcada e acabou não acontecendo. Consegue falar dois minutos agora?";
  if (G.fase(l) === "call_marcada") return oi + "Estou ligando só para confirmar a nossa conversa" + (D(l.meetingAt) ? ` de ${G.fmt(l.meetingAt)}` : "") + ". Está de pé?";
  if (G.ints(l).some(G.isIn)) return oi + "A gente conversou pelo WhatsApp e fiquei de entender melhor o seu negócio. Pode falar dois minutos?";
  const neg = G.nome(l).replace(/\s*\([^)]*\)/g, "").trim(), ok = neg && !/sem nome/i.test(neg) && neg !== G.quem(l); return oi + (n ? `É você quem cuida ${ok ? "da empresa " + neg : "do negócio"}?` : `Falo com quem cuida ${ok ? "da empresa " + neg : "do negócio"}?`);
}
const MINF = () => G.marca === "gtr" ? 50000 : 30000, rs = n => "R$ " + Math.round(n).toLocaleString("pt-BR"), rasc = l => S.rasc[l.id] = S.rasc[l.id] || {};
const numFat = v => { let k = Number(String(v || "").replace(/[^\d.,]/g, "").replace(/\.(?=\d{3})/g, "").replace(",", ".")); return k > 0 ? (k < 5000 ? k * 1000 : k) : 0 };
// o que precisa estar claro antes da call de venda: [chave, nome, valor que já temos, pergunta, dica do campo, essencial]
function ficha(l) {
  const g = G.marca === "gtr", pm = G.marca === "pump", c = G.crit(l), q = l.qualifTier || {}, t = v => temValor(v) && v !== true && v !== false ? txt(v) : "", est = Number(typeof l.faturamentoEstimado === "object" && l.faturamentoEstimado ? l.faturamentoEstimado.valor : l.faturamentoEstimado) || 0;
  return [
    ["fat", "Faturamento", (/^\s*\d{4,}\s*$/.test(txt(l.faturamento)) ? rs(+l.faturamento) + "/mês" : t(l.faturamento)) || (Number(l.faturamentoDito) > 0 ? rs(l.faturamentoDito) + "/mês" : ""), "Hoje entra mais ou menos quanto por mês? Pode ser uma faixa." + (est ? ` (estimamos ${rs(est)})` : ""), "Em mil reais por mês. Ex.: 80", 1],
    ["socios", "Sócios", t(l.socios) || t(l.socio) || (l.lemitAt ? t(l.lemitResumo) : ""), "Você toca sozinho ou tem sócio?", "Ex.: ele e o irmão", 1],
    ["decisor", "Quem decide", c.decisor ? (/^sim\W*$/i.test(t(l.decisor)) ? "" : t(l.decisor)) || "A pessoa com quem falamos" : "", "Para fechar algo assim, decide sozinho ou alguém participa?", "Ex.: ele decide com a esposa", 1],
    ["dor", "Principal problema", t(l.dor) || (c.dor ? "Já contou na conversa" : ""), g ? "Qual é o dia da semana mais fraco aí hoje?" : pm ? "O que mais trava as vendas hoje?" : "O que acontece com quem chama no WhatsApp à noite ou no meio do atendimento?", "Do jeito que ele falou", 1],
    ["vol", g ? "Pedidos por dia" : pm ? "Clientes por mês" : "Conversas por dia", [l.cotacoesDia, l.pedidosDia, l.volume].map(t).find(v => /\d/.test(v.replace(/\(.*?\)/g, ""))) || (temValor(l.cotacoesSemana) ? txt(l.cotacoesSemana) + " por semana" : ""), g ? "Num dia normal, saem quantos pedidos?" : pm ? "Vocês atendem quantos clientes por mês?" : "Mais ou menos quantas pessoas chamam por dia?", "Ex.: 40", 0],
    g || pm ? ["vende", "Como vende", t(l.comoVende) || t(l.qualificacao), g ? "Vende mais no salão, no delivery próprio ou no iFood?" : "De onde vem a maior parte dos clientes?", g ? "Ex.: mais iFood, salão no fim de semana" : "Ex.: indicação e Instagram", 0]
      : ["resp", "Quem responde o WhatsApp", t(l.quemResponde) || t(l.equipe), "Quem responde o WhatsApp hoje?", "Ex.: ele e uma atendente", 0],
    ["inv", "Marketing hoje", t(l.investeHoje) || t(q.trafegoPago) || t(l.trafegoPago) || t(q.agencia) || t(l.agencia), "Faz anúncio ou tem agência hoje? Investe quanto?", "Ex.: agência, R$ 1.500 por mês", 0],
  ];
}
const falta = l => ficha(l).filter(x => !x[2] && !rasc(l)[x[0]]);
const FALA = { fat: "o faturamento", socios: "se ele tem sócio", decisor: "quem decide", dor: "o principal problema" };
const fatN = l => { const d = numFat(rasc(l).fat) || Number(l.faturamentoDito); if (d > 0) return d; const t = txt(l.faturamento); if (/^\s*\d{4,}\s*$/.test(t)) return +t; const m = t.match(/(?:abaixo|menos) de R?\$?\s*(\d{1,3})\s*(?:mil|k)/i); return m ? m[1] * 1000 - 1 : 0 };
function pronta(l) {
  const f = ficha(l), d = rasc(l), e = f.filter(x => x[5] && !x[2] && !d[x[0]]).map(x => FALA[x[0]]), v = fatN(l), n = f.filter(x => x[2] || d[x[0]]).length;
  const j = e.length > 1 ? e.slice(0, -1).join(", ") + " e " + e.slice(-1) : e[0];
  return { n, t: f.length, e, j, baixo: v > 0 && v < MINF(), msg: v > 0 && v < MINF() ? `Fatura menos de ${rs(MINF())} por mês. Combine com o Timóteo antes de marcar a call.` : e.length ? `Antes de marcar a call, descubra ${j}.` : "Pode marcar a call de venda." };
}
function painelCall(l) {
  const f = ficha(l), d = rasc(l), p = pronta(l), tem = f.filter(x => x[2] || d[x[0]]), nao = f.filter(x => !x[2] && !d[x[0]]);
  return `<div class="pc-h"><h4>Para a call de venda</h4><span>${p.n} de ${p.t}</span></div><div class="pc-b" aria-hidden="true">${f.map(x => `<i class="${x[2] || d[x[0]] ? "on" : ""}"></i>`).join("")}</div><p class="pc-m${p.baixo ? " bx" : p.e.length ? "" : " ok"}">${esc(p.msg)}</p>
   ${nao.length ? `<h5>Falta pegar</h5><ul class="pc-l">${nao.map(x => `<li><button data-pk="${x[0]}"><b>${x[1]}</b><span>${esc(x[3])}</span><em>Anotar</em></button></li>`).join("")}</ul>` : ""}
   ${tem.length ? `<h5>Já temos</h5><ul class="pc-l">${tem.map(x => `<li class="on"><b>${x[1]}</b><span>${esc(d[x[0]] ? (x[0] === "fat" && numFat(d.fat) ? rs(numFat(d.fat)) + "/mês" : d[x[0]]) : corta(x[2], 150))}</span>${d[x[0]] ? `<button data-pk="${x[0]}" class="ed">Corrigir</button>` : ""}</li>`).join("")}</ul>` : ""}`;
}
function cheia(l) {
  const lg = (Array.isArray(l.ligacoes) ? l.ligacoes : []).slice(-6).reverse(), ms = G.ints(l).filter(i => !G.isNote(i));
  return `${G.pqHtml(l)}<div class="grp gpad" style="white-space:pre-wrap;line-height:1.45">${esc(G.resumo(l) || "Sem resumo ainda.")}</div>${G.tierHtml(l)}${G.raioxHtml(l)}
   ${lg.length ? `<div class="grp">${lg.map(g => `<div class="lg"><small>${esc(G.fmt(g.at))} · ${esc(g.por || "")}</small><b>${esc(g.resultado || "")}</b>${g.notas ? "\n" + esc(txt(g.notas)) : ""}</div>`).join("")}</div>` : ""}
   ${ms.length ? `<div class="grp"><div class="msgs">${ms.slice(-20).map(G.mHtml).join("")}</div></div>` : ""}${l.notes ? `<div class="grp gpad" style="white-space:pre-wrap;font-size:14px">${esc(txt(l.notes))}</div>` : ""}`;
}
function carta(l) {
  const p = S.treino ? [3, "Pronto para ligar"] : G.prioLig(l) || [5, l.soLigacao ? "Primeira ligação" : "Primeiro contato"], q = l.porqueLigar && typeof l.porqueLigar === "object" ? l.porqueLigar : {}, ms = G.ints(l).filter(i => !G.isNote(i)).slice(-2);
  const lg = (Array.isArray(l.ligacoes) ? l.ligacoes : []).slice(-1)[0], limpa = t => txt(t).replace(/\s*\((?:sugerir|sugest)[^)]*\)/gi, ""), porque = corta(limpa(q.motivo || q.pronto || ""), 230), alvo = corta(limpa(q.resultado || ""), 150), passo = !porque && l.nextAction && !/^não atendeu/i.test(l.nextAction) ? corta(l.nextAction, 230) : "";
  return `<span class="selo s">Atendeu</span><span class="selo n">Não atendeu</span><div class="sc1">
   <div class="ch">${G.av(l)}<div><h2>${esc(G.nome(l))}</h2><p>${esc([G.quem(l), l.city].filter(Boolean).join(" · ") || G.origem(l))}</p></div></div>
   <div class="cpl"><span class="pl ${p[0] <= 2 ? "red" : "ac"}">${esc(p[1])}</span>${fatN(l) >= 1000 ? `<span class="pl${fatN(l) < MINF() ? " red" : " green"}">${fatN(l) % 1000 === 999 ? "Abaixo de R$ " + Math.ceil(fatN(l) / 1000) : "R$ " + Math.round(fatN(l) / 1000)} mil/mês</span>` : `<span class="pl">Sem faturamento</span>`}<span class="pl">${esc(G.origem(l))}</span>${G.crit(l).decisor ? `<span class="pl green">Decide</span>` : ""}</div>
   <div class="ctl"><a data-a="lig">${esc(S.treino ? "(00) 00000-0000" : G.foneFmt(l.phone).replace("+55 ", ""))}</a><button data-cp="${esc(G.foneFmt(l.phone))}">Copiar</button></div>
   <div class="cx ab"><h4>Comece assim</h4><p>${esc(abertura(l))}</p></div>
   <div class="cx pc" data-pc>${painelCall(l)}</div>
   ${temValor(l.objecao) ? `<div class="cx"><h4>Objeção que ele já deu</h4><p>${esc(corta(l.objecao, 170))}</p></div>` : ""}
   ${porque || alvo || passo ? `<div class="cx"><h4>${porque || alvo ? "Por que ligar" : "Próximo passo"}</h4><p>${esc([porque, alvo].filter(Boolean).join(" ") || passo)}</p></div>` : ""}
   ${ms.length ? `<div class="cx"><h4>Última conversa no WhatsApp</h4><ul>${ms.map(i => `<li class="um${G.isIn(i) ? "" : " o"}"><small>${G.isIn(i) ? "Ele" : "Nós"} · ${esc(G.ago(i.at))}</small>${esc(corta(i.txt || i.text, 220))}</li>`).join("")}</ul></div>` : ""}
   ${lg ? `<div class="cx"><h4>Última ligação</h4><p>${esc(G.fmt(lg.at))} · ${esc(lg.por || "")} · ${esc(lg.resultado || "")}${lg.notas ? ": " + esc(corta(lg.notas, 170)) : ""}</p></div>` : ""}
   <button class="cmais" data-mais>Ver ficha completa</button><div class="cful" hidden></div></div>`;
}
function mostrar() {
  S.lig = 0; S.via = {}; while (S.i < S.ids.length) { const l = pega(S.ids[S.i]), g = l && !S.treino && (Array.isArray(l.ligacoes) ? l.ligacoes : []).slice(-1)[0]; if (l && !G.foraDaFila(l) && !(g && Date.now() - +D(g.at) < 10 * MIN && g.por !== eu())) break; S.i++ }
  pintarTopo(); const dk = $("#dk"); if (S.i >= S.ids.length) return encerrar(true);
  const l = S.l = pega(S.ids[S.i]), sobra = S.ids.length - S.i - 1; dk.innerHTML = `${sobra > 1 ? `<div class="gc b"></div>` : ""}${sobra ? `<div class="gc a"></div>` : ""}<article class="ct" id="ct" tabindex="-1">${carta(l)}</article>`;
  const dg = G.digits(l.phone); cx.querySelectorAll("a[data-a=lig]").forEach(a => S.treino ? a.removeAttribute("href") : a.href = "tel:+" + dg); const wa = cx.querySelector(".lac [data-a=wa]"); if (S.treino) wa.removeAttribute("href"); else wa.href = G.waUrl(dg);
  $("#lside").innerHTML = `<h3>Ficha completa</h3><div class="cful">${cheia(l)}</div>`; $("#lside").scrollTop = 0;
  const ct = $("#ct"); ct.onclick = e => { const m = e.target.closest("[data-mais]"); if (m) { const f = ct.querySelector(".cful"); if (!f.innerHTML) f.innerHTML = cheia(l); f.hidden = !f.hidden; m.textContent = f.hidden ? "Ver ficha completa" : "Esconder ficha" } const c = e.target.closest("[data-cp]"); if (c) { try { navigator.clipboard.writeText(c.dataset.cp).then(() => { c.textContent = "Copiado" }) } catch (x) {} } if (e.target.closest("[data-a=lig]")) acoes(e); const k = e.target.closest("[data-pk]"); if (k) anotar(l, k) };
  arrastar(ct);
}
function anotar(l, b) {
  const k = b.dataset.pk, x = ficha(l).find(y => y[0] === k), li = b.closest("li"), pc = b.closest("[data-pc]"); li.innerHTML = `<form><label><b>${x[1]}</b><input${k === "fat" ? ' inputmode="decimal"' : ""} placeholder="${esc(x[4])}" value="${esc(rasc(l)[k] || "")}" autocomplete="off"></label><button>OK</button></form>`;
  const f = li.firstChild, i = f.querySelector("input"); i.focus(); let feito = false; const fim = () => { if (feito) return; feito = true; const v = i.value.trim(); if (v) rasc(l)[k] = v; else delete rasc(l)[k]; if (pc.isConnected) pc.innerHTML = painelCall(l) }; f.onsubmit = e => { e.preventDefault(); fim() }; i.onblur = () => setTimeout(fim, 120);
}
function arrastar(ct) {
  let x0 = 0, y0 = 0, dx = 0, on = false, id = null, t0 = 0; const s = ct.querySelector(".selo.s"), n = ct.querySelector(".selo.n");
  const poe = d => { ct.style.transform = d ? `translateX(${d}px) rotate(${d / 26}deg)` : ""; s.style.opacity = Math.min(1, Math.max(0, d / 90)); n.style.opacity = Math.min(1, Math.max(0, -d / 90)) };
  ct.addEventListener("pointerdown", e => { if (e.target.closest("a,button,input,label") || (e.pointerType === "mouse" && e.button)) return; x0 = e.clientX; y0 = e.clientY; id = e.pointerId; on = false; dx = 0; t0 = Date.now(); ct.classList.remove("vai") });
  ct.addEventListener("pointermove", e => { if (e.pointerId !== id) return; const mx = e.clientX - x0, my = e.clientY - y0; if (!on) { if (Math.abs(mx) < 10) return; if (Math.abs(my) > Math.abs(mx)) { id = null; return } on = true; try { ct.setPointerCapture(id) } catch (x) {} } dx = mx; poe(dx) });
  const fim = e => { if (e.pointerId !== id) return; id = null; if (!on) return; on = false; ct.classList.add("vai"); const v = Math.abs(dx) / Math.max(1, Date.now() - t0); if (e.type === "pointerup" && (Math.abs(dx) > Math.min(130, ct.offsetWidth * .3) || (v > .7 && Math.abs(dx) > 55))) { const d = dx > 0 ? 1 : -1; vib(12); poe(d * 70); (d > 0 ? atendeu : naoAtendeu)() } else poe(0) };
  ct.addEventListener("pointerup", fim); ct.addEventListener("pointercancel", fim);
}
const solta = () => { const c = $("#ct"); if (c) { c.classList.add("vai"); c.style.transform = ""; c.querySelectorAll(".selo").forEach(x => x.style.opacity = 0) } };
function sair(d) { const c = $("#ct"); S.i++; if (!c) return mostrar(); c.classList.add("vai"); c.style.transform = d ? `translateX(${d * innerWidth}px) rotate(${d * 14}deg)` : "translateY(-60px) scale(.94)"; c.style.opacity = d ? 1 : 0; setTimeout(() => S && mostrar(), 240) }
function acoes(e) {
  const b = e.target.closest("[data-a]"); if (!b || !S) return; const a = b.dataset.a; mexeu();
  if (a === "lig") { if (!S.desde) pausar(false); S.via.tel = 1; S.lig = S.lig || Date.now(); pintarTempo(); if (S.treino) G.toast("No treino o telefone não disca. Finja que ligou e arraste a carta.") }
  else if (a === "wa") { if (!S.desde) pausar(false); S.lig = S.lig || Date.now(); S.via.wa = 1; pintarTempo(); G.toast(S.treino ? "No treino o WhatsApp não abre. Finja que ligou e arraste a carta." : "Na conversa, toque no telefone lá em cima para ligar") }
  else if (a === "sim") atendeu(); else if (a === "nao") naoAtendeu();
  else if (a === "pular") { S.n.p++; if (!S.treino) S.ids.push(S.ids[S.i]), S.pul = (S.pul || 0) + 1; if (S.pul > S.total) { S.i = S.ids.length; return encerrar(true) } sair(0) }
  else if (a === "desfazer") desfazer();
}

/* ---------- folhas ---------- */
function folha(html, fixa) { const f = document.createElement("div"); f.className = "lfs"; f.innerHTML = `<div class="lf" role="dialog" aria-modal="true">${html}</div>`; document.body.append(f); if (!fixa) f.addEventListener("click", e => { if (e.target === f || e.target.closest("[data-x]")) { f.remove(); solta() } }); return f }
const X = `<button class="iconb" data-x aria-label="Voltar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
const ops = (nome, a, sel, g) => `<div class="ops${g ? " g" : ""}" data-g="${nome}">${a.map(([v, t, d]) => `<button type="button" data-v="${esc(v)}" aria-pressed="${v === sel}">${t}${d ? `<small>${d}</small>` : ""}</button>`).join("")}</div>`;
const util = d => { const k = z2(d.getDate()) + "/" + z2(d.getMonth() + 1); return d.getDay() > 0 && d.getDay() < 6 && !["24/12", "25/12", "31/12", "01/01"].includes(k) };
const agenda = () => ((G.sdr && G.sdr.agendaOcupada) || []).some.bind((G.sdr && G.sdr.agendaOcupada) || []);
const livre = t => !agenda()(b => t < +new Date(b.f) && t + 45 * MIN > +new Date(b.i)) && !ocup.some(o => Math.abs(o - t) < 45 * MIN) && !G.L.some(l => l.meetingAt && !l.resultadoCall && Math.abs(+D(l.meetingAt) - t) < 45 * MIN);
const nomeDia = d => { const h = dLoc(new Date()), a = dLoc(new Date(Date.now() + DIA)), k = dLoc(d); return k === h ? "hoje" : k === a ? "amanhã" : d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" }).replace(".", "") };
function vagas() { const r = [], d = new Date(); for (let i = 0; i < 12 && r.length < 4; i++, d.setDate(d.getDate() + 1)) { if (!util(d)) continue; let n = 0; for (const h of [10, 14, 16, 11, 15, 17]) { const t = new Date(d); t.setHours(h, 0, 0, 0); if (+t < Date.now() + 90 * MIN || !livre(+t) || n >= 2) continue; r.push(t); n++ } } return r.sort((a, b) => a - b).slice(0, 4) }
function voltas() { const r = [], n = new Date(), f = (d, h) => { const x = new Date(n); x.setDate(x.getDate() + d); while (d && !util(x)) x.setDate(x.getDate() + 1); x.setHours(h, 0, 0, 0); return x }; const m = new Date(+n + 2 * H); m.setMinutes(0, 0, 0); if (m.getHours() >= 9 && m.getHours() <= 19 && util(m)) r.push(m); r.push(f(1, 10), f(1, 15), f(3, 10)); const v = new Set(); return r.filter(x => !v.has(+x) && v.add(+x)) }
function ligaOps(f, st, muda) { f.addEventListener("click", e => { const b = e.target.closest(".ops [data-v]"); if (!b) return; const g = b.closest("[data-g]"); g.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); st[g.dataset.g] = b.dataset.v; vib(6); muda && muda(g.dataset.g) }) }

function naoAtendeu() {
  if (!S || document.querySelector(".lfs")) return; const l = S.l, vs = voltas(), n = (Array.isArray(l.ligacoes) ? l.ligacoes : []).filter(g => /Não atendeu/.test(g.resultado || "") && Date.now() - +D(g.at) < 7 * DIA).length;
  const st = { tel: S.via.wa && !S.via.tel ? "nao" : "tocou", wa: S.via.wa ? "tocou" : "nao", vol: String(+vs[0]) };
  const f = folha(`<header><div><h2>Não atendeu</h2><p>${esc(G.nome(l))}${n ? ` · ${n + 1}ª tentativa na semana` : ""}</p></div>${X}</header><div class="cp">
   <div class="q"><b>Pelo telefone</b>${ops("tel", [["tocou", "Tocou e não atendeu"], ["caixa", "Caixa postal"], ["mudo", "Nem tocou"], ["inexiste", "Número não existe"], ["nao", "Não tentei"]], st.tel)}</div>
   <div class="q"><b>Pelo WhatsApp</b>${ops("wa", [["nao", "Não tentei"], ["tocou", "Tocou e não atendeu"], ["mudo", "Nem tocou"], ["sem", "Não tem WhatsApp"]], st.wa)}</div>
   <div class="q" data-vol><b>Tentar de novo</b>${ops("vol", vs.map(d => [String(+d), nomeDia(d) + " às " + z2(d.getHours()) + "h"]), st.vol)}</div><p class="er" hidden></p></div><footer><button class="gd">Salvar e ir para o próximo</button></footer>`);
  ligaOps(f, st, () => f.querySelector("[data-vol]").hidden = st.tel === "inexiste" && st.wa !== "tocou" && st.wa !== "mudo");
  f.querySelector(".gd").onclick = () => {
    const er = f.querySelector(".er"); if (st.tel === "nao" && st.wa === "nao") { er.hidden = false; er.textContent = "Marque por onde você tentou."; return }
    const T1 = { tocou: "telefone tocou e não atendeu", caixa: "telefone caiu na caixa postal", mudo: "telefone nem tocou", inexiste: "número não existe" }, W1 = { tocou: "WhatsApp tocou e não atendeu", mudo: "WhatsApp nem tocou", sem: "não tem WhatsApp" };
    const morto = st.tel === "inexiste" && !["tocou", "mudo"].includes(st.wa), notas = [T1[st.tel], W1[st.wa]].filter(Boolean).join("; "), v = new Date(+st.vol);
    const up = morto ? { telefoneInvalido: true, ligarDepoisDe: null, retornoLigacaoEm: null, nextAction: "Número não existe: achar outro telefone antes de ligar de novo" } : { ligarDepoisDe: v.toISOString(), retornoLigacaoEm: null, nextAction: `Não atendeu: SDR manda mensagem leve e ${eu() || "o vendedor"} tenta de novo ${nomeDia(v)} às ${hLoc(v)}` };
    gravar(f, morto ? "Número errado" : "Não atendeu", notas, up, { canalTel: st.tel, canalWa: st.wa }, "x", -1);
  };
}
function atendeu() {
  if (!S || document.querySelector(".lfs")) return; const l = S.l, st = {}, va = vagas(), vo = voltas(), fq = ficha(l).filter(x => !x[2]), semNome = !temValor(G.quem(l)), prox = S.ids.length - S.i > 1;
  const f = folha(`<header><div><h2>Como foi a ligação?</h2><p>${esc(G.nome(l))}</p></div>${X}</header><div class="cp">
   ${ops("res", [["call", "Marcou a call"], ["volta", "Ligar de novo", "Pediu outro horário ou falei com outra pessoa"], ["pensa", "Vai pensar", "Continua sendo cuidado pelo WhatsApp"], ["nao", "Sem interesse ou não serve"], ["errado", "Número errado"]], "", true)}
   <div data-bl hidden></div>
   <div class="q" data-nt hidden><b>O que ele falou? <small>do jeito dele</small></b><div class="ops" data-at style="margin-bottom:9px"></div><textarea placeholder="Pode ditar pelo microfone do teclado" aria-label="O que ele falou"></textarea></div>
   ${fq.length || semNome ? `<div class="q dd" data-fx hidden><b>O que ainda falta saber <small>preencha o que descobriu</small></b>${semNome ? `<label>Nome de quem falou<input data-k="nome"></label>` : ""}${fq.map(x => `<label>${x[1]}${x[5] ? ' <i>importante</i>' : ""}<input data-k="${x[0]}"${x[0] === "fat" ? ' inputmode="decimal"' : ""} placeholder="${esc(x[4])}" value="${esc(rasc(l)[x[0]] || "")}"></label>`).join("")}</div>` : ""}
   <p class="er" hidden></p></div><footer hidden><button class="gd">${prox ? "Salvar e ir para o próximo" : "Salvar"}</button></footer>`);
  const bl = f.querySelector("[data-bl]"), nt = f.querySelector("[data-nt]"), ta = nt.querySelector("textarea"), fx = f.querySelector("[data-fx]"), at = f.querySelector("[data-at]");
  const AT = { volta: ["Falei com funcionário", "Estava ocupado", "Pediu para ligar depois"], pensa: ["Quer ver por escrito", "Vai falar com o sócio", "Achou interessante"], call: ["Quer ver funcionando", "Quer resolver logo"], nao: [], errado: [] };
  const quando = (n, a) => `${ops(n, a.map(d => [String(+d), nomeDia(d) + " às " + z2(d.getHours()) + "h"]), "")}<div class="d2"><input type="date" data-d min="${dLoc(new Date())}" aria-label="Outro dia"><input type="time" data-h step="900" aria-label="Outra hora"></div><p class="av1" hidden></p>`;
  const conf = () => { const d = bl.querySelector("[data-d]"), h = bl.querySelector("[data-h]"), w = bl.querySelector(".av1"); if (!d || !w) return; const t = d.value && h.value ? new Date(d.value + "T" + h.value) : null; st.t = t; w.hidden = true; if (t && t < Date.now()) { w.hidden = false; w.textContent = "Esse horário já passou." } else if (t && st.res === "call" && !livre(+t)) { w.hidden = false; w.textContent = "Já existe compromisso perto desse horário." } };
  ligaOps(f, st, g => {
    if (g === "res") { const gr = f.querySelector("[data-g=res]"), dn = gr.classList.toggle("um1"); if (!dn) { gr.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", false)); bl.hidden = nt.hidden = true; if (fx) fx.hidden = true; f.querySelector("footer").hidden = true; return } const r = st.res; st.t = null; st.mot = null; bl.hidden = r === "pensa" || r === "errado";
      bl.className = "q"; bl.innerHTML = r === "call" ? `<b>Dia e hora da call</b>` + quando("sl", va) : r === "volta" ? `<b>Ligar quando?</b>` + quando("sl", vo) : r === "nao" ? `<b>Qual foi o motivo?</b>` + ops("mot", [["Já tem quem faça", "Já tem quem faça"], ["Sem dinheiro agora", "Sem dinheiro agora"], ["Negócio pequeno demais", "Negócio pequeno demais"], ["Não quis ouvir", "Não quis ouvir"], ["Fechou o negócio", "Fechou o negócio"], ["Pediu para não ligar mais", "Pediu para não ligar mais"]], "") + `<label class="sw" style="margin-top:10px"><span>Guardar para falar daqui a 30 dias</span><input type="checkbox" role="switch" data-gd checked></label>` : "";
      nt.hidden = r === "errado"; at.innerHTML = (AT[r] || []).map(t => `<button type="button" data-t="${t}">${t}</button>`).join(""); at.hidden = !at.innerHTML; if (fx) fx.hidden = r === "errado" || r === "nao"; delete f.dataset.ok; f.querySelector(".gd").textContent = prox ? "Salvar e ir para o próximo" : "Salvar"; f.querySelector("footer").hidden = false;
      nt.querySelector("b small").textContent = r === "nao" ? "opcional" : "do jeito dele"; f.querySelector(".er").hidden = true; setTimeout(() => (bl.hidden ? nt : bl).scrollIntoView({ block: "nearest", behavior: "smooth" }), 40) }
    if (g === "sl") { const d = new Date(+st.sl); bl.querySelector("[data-d]").value = dLoc(d); bl.querySelector("[data-h]").value = hLoc(d); conf() }
    if (g === "mot") { const s = bl.querySelector("[data-gd]"); if (/não ligar mais|Fechou o neg/.test(st.mot)) { s.checked = false; s.disabled = /não ligar mais/.test(st.mot) } else s.disabled = false }
  });
  bl.addEventListener("input", e => { if (e.target.matches("[data-d],[data-h]")) { bl.querySelectorAll("[data-g=sl] button").forEach(x => x.setAttribute("aria-pressed", false)); conf() } });
  at.onclick = e => { const b = e.target.closest("[data-t]"); if (b) { ta.value = (ta.value ? ta.value.replace(/\s*$/, ". ") : "") + b.dataset.t; b.remove() } };
  f.querySelector(".gd").onclick = () => {
    const er = f.querySelector(".er"), erro = m => { er.hidden = false; er.textContent = m; er.scrollIntoView({ block: "nearest" }) }, r = st.res, notas = ta.value.trim();
    if ((r === "call" || r === "volta") && !st.t) return erro("Escolha o dia e a hora."); if (st.t && st.t < Date.now()) return erro("Esse horário já passou.");
    if (r === "nao" && !st.mot) return erro("Escolha o motivo."); if (["call", "volta", "pensa"].includes(r) && !notas) return erro("Conte em uma frase o que ele falou.");
    const up = { retornoLigacaoEm: null, ligarDepoisDe: null, criterios: {} }, hj = new Date().toISOString(); let res = "", tp = "a";
    const v = {}, dados = []; f.querySelectorAll("[data-k]").forEach(i => { v[i.dataset.k] = i.value.trim(); if (S.rasc[l.id] && i.dataset.k !== "nome") { if (v[i.dataset.k]) rasc(l)[i.dataset.k] = v[i.dataset.k]; else delete rasc(l)[i.dataset.k] } });
    if (r === "call" && !f.dataset.ok) { const p = pronta(l), av = p.baixo ? p.msg : p.e.length ? `Ainda falta saber ${p.j}. Pergunte antes de desligar, se der.` : ""; if (av) { f.dataset.ok = 1; erro(av); f.querySelector(".gd").textContent = "Marcar a call mesmo assim"; return } }
    const dito = " (dito na ligação)"; if (v.nome) up.contact = v.nome;
    if (v.fat) { const k = numFat(v.fat); if (k) up.faturamentoDito = Math.round(k); up.faturamento = (k ? rs(k) + "/mês" : v.fat) + dito; dados.push("faturamento " + (k ? rs(k) : v.fat)) }
    if (v.socios) { up.socios = v.socios + dito; dados.push("sócios: " + v.socios) } if (v.decisor) { up.decisor = v.decisor + dito; up.criterios.decisor = true; dados.push("quem decide: " + v.decisor) } if (v.dor) { up.dor = v.dor; up.criterios.dor = true; dados.push("problema: " + v.dor) }
    if (v.vol) { up.pedidosDia = v.vol + dito; dados.push("volume: " + v.vol) } if (v.vende) { up.comoVende = v.vende + dito; dados.push("como vende: " + v.vende) } if (v.resp) { up.quemResponde = v.resp + dito; dados.push("responde o WhatsApp: " + v.resp) } if (v.inv) { up.investeHoje = v.inv + dito; dados.push("marketing hoje: " + v.inv) }
    if (r === "call") { res = "Marcou reunião"; tp = "c"; up.criterios.aceitou = true; Object.assign(up, { meetingAt: st.t.toISOString(), fase: "call_marcada", vesperaEnviadaEm: null, confirmouVespera: false, confirmacaoDiaEm: null, lembrete1hEm: null, link10Em: null, confirmacao: "pendente", resultadoCall: null, noShow: false, horarioProposto: null, remarcarTentativas: 0, nextAction: "Reunião marcada por ligação: SDR manda confirmação com dia, hora e link" + (pronta(l).e.length ? ". Falta saber: " + pronta(l).j : "") }) }
    else if (r === "volta") { res = "Atendeu, ligar de novo"; Object.assign(up, { fase: "ligar", retornoLigacaoEm: st.t.toISOString(), nextAction: `${eu() || "Vendedor"} liga de novo ${G.fmt(st.t)} (combinado na ligação)` }) }
    else if (r === "pensa") { res = "Atendeu, vai pensar"; Object.assign(up, { fase: "qualificando", proximoToqueEm: dLoc(new Date(Date.now() + 2 * DIA)), nextAction: "Atendeu e vai pensar: SDR retoma pelo WhatsApp com base no que ele falou" }) }
    else if (r === "errado") { res = "Número errado"; Object.assign(up, { telefoneInvalido: true, nextAction: "Número errado: achar outro telefone antes de ligar de novo" }) }
    else { const g = bl.querySelector("[data-gd]").checked, para = /não ligar mais/.test(st.mot); res = "Sem interesse: " + st.mot.toLowerCase(); up.objecao = st.mot;
      Object.assign(up, g ? { fase: "nutricao", proximoToqueEm: dLoc(new Date(Date.now() + 30 * DIA)), nextAction: "Sem interesse agora (" + st.mot.toLowerCase() + "): retomar em 30 dias" } : { fase: "perdido", motivoPerda: st.mot, nextAction: para ? "Pediu para não ligar mais: não contatar" : "Encerrado: " + st.mot.toLowerCase() }); if (para) up.naoContatar = true }
    gravar(f, res, notas, up, Object.assign(S.via.wa || S.via.tel ? { canal: S.via.wa && S.via.tel ? "operadora e WhatsApp" : S.via.wa ? "WhatsApp" : "operadora" } : {}, dados.length ? { dados: dados.join("; ") } : {}), tp, 1);
  };
}

/* ---------- gravação ---------- */
async function gravar(f, res, notas, up, extra, tp, lado) {
  const b = f.querySelector(".gd"), l = S.l, at = new Date().toISOString(); b.disabled = true; b.textContent = "Salvando…";
  const d = S.lig ? Math.min(3 * 3600, Math.round((Date.now() - S.lig) / 1000)) : null, lg = Object.assign({ at, tipo: "Ligação (telefone)", resultado: res, notas, por: eu() || "Gustavo", via: "iniciar ligações" }, d ? { duracaoSeg: d } : {}, extra);
  const nota = { at, by: lg.por, dir: "note", type: "ligacao", txt: `Ligação (telefone) · ${res}${notas ? ": " + notas : ""}${extra.dados ? " · " + extra.dados : ""}` }; up.updatedAt = at; if (up.criterios && !Object.keys(up.criterios).length) delete up.criterios;
  const antes = {}; Object.keys(up).forEach(k => antes[k] = l[k] === undefined ? null : l[k]);
  try {
    if (!S.treino) await registra(l.id, lg, nota, up);
    if (!S.treino) S.vistos.push(l.id); S.n.f++; if (tp === "x") S.n.x++; else S.n.a++; if (tp === "c") { S.n.c++; ocup.push(+new Date(up.meetingAt)) }
    S.ult = { id: l.id, at, antes, tp, i: S.i }; mexeu(); f.remove(); vib(tp === "c" ? [20, 60, 30] : 10); G.toast(tp === "c" ? "Call marcada" : res.split(":")[0]); S.lig = 0; salvarSessao(true); sair(lado);
  } catch (e) { b.disabled = false; b.textContent = "Tentar salvar de novo"; const er = f.querySelector(".er"); er.hidden = false; er.textContent = navigator.onLine === false ? "Sem internet. O que você escreveu continua aqui." : "Não salvou: " + (e.message || e) }
}
async function registra(id, lg, nota, up) {
  const { error } = await sb().rpc("ligacao_registrar", { p_id: id, p_ligacao: lg, p_nota: nota, p_campos: up }); if (!error) return; if (!semBanco(error)) throw error;
  const s = await G.db.doc("leads/" + id).get(); if (!s.exists) throw new Error("lead não encontrado"); const d = s.data(), A = v => Array.isArray(v) ? v : [];
  await G.db.doc("leads/" + id).update(Object.assign({}, up, up.criterios ? { criterios: Object.assign({}, d.criterios || {}, up.criterios) } : {}, { ligacoes: A(d.ligacoes).concat([lg]), interactions: A(d.interactions).concat([nota]) }));
}
async function desfazer() {
  const u = S.ult; if (!u) return; const bt = $("#ldf"); bt.disabled = true;
  try {
    if (!S.treino) { const { error } = await sb().rpc("ligacao_desfazer", { p_id: u.id, p_at: u.at, p_antes: u.antes }); if (error) { if (!semBanco(error)) throw error; const d = (await G.db.doc("leads/" + u.id).get()).data(), A = v => Array.isArray(v) ? v : []; await G.db.doc("leads/" + u.id).update(Object.assign({}, u.antes, { ligacoes: A(d.ligacoes).filter(x => x.at !== u.at), interactions: A(d.interactions).filter(x => !(x.at === u.at && x.type === "ligacao")) })) }
      const l = G.L.find(x => x.id === u.id); if (l) { Object.assign(l, u.antes); l.ligacoes = (l.ligacoes || []).filter(x => x.at !== u.at) } S.vistos = S.vistos.filter(x => x !== u.id) }
    S.n.f--; if (u.tp === "x") S.n.x--; else S.n.a--; if (u.tp === "c") S.n.c--; S.ult = null; S.i = u.i; G.toast("Desfeito"); salvarSessao(true); mostrar();
  } catch (e) { G.toast("Não deu para desfazer") } finally { bt.disabled = false }
}

/* ---------- fim ---------- */
function encerrar(acabou) {
  if (!S) return; acabou = acabou === true; const s = seg(), n = S.n, tr = S.treino; S.acum = s; S.desde = 0; salvarSessao(true, true); if (!tr) guarda.por("sessao", null); clearInterval(tique);
  cx.innerHTML = topoFechar + `<div class="lini"><div><h1>${tr ? "É assim que funciona" : acabou ? "Fila concluída" : "Bom trabalho" + (eu() ? ", " + esc(eu()) : "")}</h1>${tr ? `<p>Quando for de verdade, cada carta é um lead seu e tudo o que você marcar vai para o CRM.</p>` : `<div class="lsm"><div><b>${dur(s)}</b><small>dedicados a ligações</small></div><div><b>${n.f}</b><small>ligações registradas</small></div><div><b>${n.a}</b><small>atenderam${n.f ? " · " + Math.round(100 * n.a / n.f) + "%" : ""}</small></div><div><b>${n.c}</b><small>calls marcadas</small></div><div><b>${n.x}</b><small>não atenderam</small></div></div>`}
   ${tr ? opiniao() : ""}${tr ? `<button class="lgo" data-l="ini">Ir para a fila real</button>` : ""}<button class="lgo${tr ? " s" : ""}" data-l="fechar">${tr ? "Agora não" : "Voltar ao CRM"}</button></div></div>`;
  S = null; if (tr) guarda.por("viu_" + N, "testou"); const i = cx.querySelector("[data-l=ini]"); if (i) i.onclick = telaInicio; ligaOpiniao();
}
const opiniao = () => `<div class="q" data-op><p style="margin-bottom:8px">O que você achou?</p><div class="ops"><button data-n="1">Gostei</button><button data-n="0">Precisa melhorar</button></div><textarea hidden rows="2" style="width:100%;margin-top:9px;border:0;border-radius:14px;padding:12px 14px;font-size:16px;background:var(--card)" placeholder="O que mudaria? (opcional)"></textarea><button class="lgo s" hidden data-env style="width:100%;margin-top:9px">Enviar opinião</button></div>`;
function ligaOpiniao() {
  const o = cx.querySelector("[data-op]"); if (!o) return; let n = null; o.onclick = async e => { const b = e.target.closest("[data-n]"); if (b) { n = b.dataset.n === "1"; o.querySelectorAll("[data-n]").forEach(x => x.setAttribute("aria-pressed", x === b)); o.querySelector("textarea").hidden = o.querySelector("[data-env]").hidden = false }
    const v = e.target.closest("[data-env]"); if (v) { v.disabled = true; const { error } = await sb().from("novidade_opinioes").insert({ novidade: N, nome: eu(), gostou: n, texto: o.querySelector("textarea").value.trim().slice(0, 1500) }); if (error) { v.disabled = false; v.textContent = "Não enviou. Tentar de novo" } else o.innerHTML = "<p>Obrigado! O Timóteo vai ler.</p>" } };
}
cx.addEventListener("click", e => { if (e.target.closest("[data-l=fechar]")) fecharModo() });
["pointerdown", "keydown"].forEach(t => cx.addEventListener(t, () => mexeu(), true)); document.addEventListener("visibilitychange", () => { if (!S) return; if (document.hidden) salvarSessao(true); else mexeu() }); addEventListener("pagehide", () => salvarSessao(true));
addEventListener("popstate", () => { if (cx.hidden) return; const f = [...document.querySelectorAll(".lfs")].pop(); if (f && !(S && S.perguntando)) { f.remove(); solta(); history.pushState({ lm: 1 }, "") } else if (S && !S.treino) { encerrar(); history.pushState({ lm: 1 }, "") } else fecharModo() });
document.addEventListener("keydown", e => { if (cx.hidden || !S || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; const f = [...document.querySelectorAll(".lfs")].pop(); if (e.key === "Escape" && f && !S.perguntando) { f.remove(); solta(); return } if (f) return; if (e.key === "ArrowRight") atendeu(); else if (e.key === "ArrowLeft") naoAtendeu() });
document.addEventListener("click", e => { if (e.target.closest("#bIniciar")) abrirModo() });

/* ---------- tempo da equipe na aba Ligações ---------- */
let eqP = "hoje", eqC = null, eqT = 0, opC = null;
async function lerEquipe() {
  if (semTabela || !sb() || Date.now() - eqT < 45000) return; eqT = Date.now(); const { data, error } = await sb().from("ligacao_sessoes").select("nome,inicio,segundos,feitas,atenderam,agendadas,fim,ultimo_sinal").gte("inicio", new Date(Date.now() - 31 * DIA).toISOString()).order("inicio", { ascending: false }).limit(1000); if (error) { if (semBanco(error)) semTabela = true; return } eqC = data;
  if (window.EU && EU.papel === "admin") { const r = await sb().from("novidade_opinioes").select("nome,gostou,texto,em").order("em", { ascending: false }).limit(5); if (!r.error) opC = r.data } pintarEquipe();
}
function pintarEquipe() {
  const e = $("#lgEq"); if (!e || !Array.isArray(eqC)) return; const adm = window.EU && EU.papel === "admin", h = new Date(); h.setHours(0, 0, 0, 0); const de = eqP === "hoje" ? +h : eqP === "semana" ? +h - ((h.getDay() + 6) % 7) * DIA : +h - 29 * DIA, p = {};
  eqC.filter(x => +new Date(x.inicio) >= de).forEach(x => { const o = p[x.nome] = p[x.nome] || { s: 0, f: 0, a: 0, c: 0, v: false }; o.s += x.segundos; o.f += x.feitas; o.a += x.atenderam; o.c += x.agendadas; if (!x.fim && Date.now() - +new Date(x.ultimo_sinal) < 3 * MIN) o.v = true });
  const a = Object.entries(p).sort((x, y) => y[1].s - x[1].s); if (!a.length && !adm && !eqC.length) { e.innerHTML = ""; return }
  e.innerHTML = `<div class="eq"><div class="eq-h"><b>${adm ? "Tempo da equipe em ligações" : "Seu tempo em ligações"}</b><div class="seg">${[["hoje", "Hoje"], ["semana", "Semana"], ["mes", "30 dias"]].map(([k, n]) => `<button data-eqp="${k}" aria-pressed="${k === eqP}">${n}</button>`).join("")}</div></div>
   ${a.length ? `<div class="eq-r t"><span></span><span>Tempo</span><span>Ligações</span><span>Atendidas</span><span>Calls</span></div>` + a.map(([n, o]) => `<div class="eq-r"><b>${esc(n)}${o.v ? ` <span class="pl green">agora</span>` : ""}</b><span>${dur(o.s)}</span><span>${o.f}</span><span>${o.a}</span><span>${o.c}</span></div>`).join("") : `<p>Ninguém iniciou ligações nesse período.</p>`}
   ${adm && opC && opC.length ? opC.map(o => `<div class="eq-op"><b>${esc(o.nome)}</b> ${o.gostou ? "gostou" : "pediu melhoria"}${o.texto ? ": " + esc(o.texto) : ""} <small>${esc(G.ago(o.em))}</small></div>`).join("") : ""}</div>`;
}
document.addEventListener("click", e => { const b = e.target.closest("[data-eqp]"); if (b) { eqP = b.dataset.eqp; pintarEquipe() } });
window.LigPainel = () => { pintarEquipe(); lerEquipe() }; setInterval(() => { if (!document.hidden && G.tab === "lig" && !window.LIGANDO) lerEquipe() }, 60000);

/* ---------- versão nova do site: avisa e troca sem depender do cache do navegador ---------- */
let vT = 0; async function versao() {
  if (document.hidden || Date.now() - vT < 60000 || document.querySelector(".vnova")) return; vT = Date.now(); let v = ""; try { const r = await fetch("versao.txt?t=" + Date.now(), { cache: "no-store" }); if (!r.ok) return; v = (await r.text()).trim() } catch (e) { return }
  if (!/^\w{6,20}$/.test(v) || v <= (window.VERSAO || "")) return; const ir = () => location.replace(location.pathname + "?v=" + v), livre = !window.LIGANDO && !document.querySelector(".sheet.on,.conv,.lfs") && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || "") && !new URLSearchParams(location.search).get("v")?.includes(v);
  if (livre && Date.now() - ini < 15000) return ir(); const b = document.createElement("button"); b.className = "vnova"; b.textContent = "O site foi atualizado. Tocar para ver"; b.onclick = ir; document.body.append(b);
}
const ini = Date.now(); versao(); setInterval(versao, 180000); document.addEventListener("visibilitychange", versao);

/* ---------- convite para o time testar ---------- */
function convite() {
  if (!window.EU || window.LIGANDO) return; const v = guarda.ler("viu_" + N, null); if (v === "testou" || v === "nao" || (v && Date.now() - v < 20 * H)) return; const vez = guarda.ler("vez_" + N, 0) + 1; guarda.por("vez_" + N, vez);
  const c = document.createElement("div"); c.className = "conv"; c.setAttribute("role", "dialog"); c.setAttribute("aria-modal", "true");
  c.innerHTML = `<div><div class="cdm" aria-hidden="true"><i></i><i></i><i>${IC.ph}</i></div><h2>${esc(EU.nome)}, quer testar um jeito novo de ligar?</h2><p>Um lead por vez, com o que você precisa saber na tela. Atendeu, arraste para a direita. Não atendeu, para a esquerda. O CRM se atualiza sozinho.</p><p>É opcional: a lista de sempre continua na aba Ligações.</p><button class="lgo" data-c="t">Testar com leads de exemplo</button><button class="lgo s" data-c="d">${vez >= 3 ? "Não mostrar mais" : "Agora não"}</button></div>`;
  document.body.append(c); c.querySelector("[data-c=t]").focus({ preventScroll: true });
  c.onclick = e => { const b = e.target.closest("[data-c]"); if (!b) return; c.remove(); if (b.dataset.c === "t") { G.irPara("lig"); abrirModo(); comecar(null, true) } else guarda.por("viu_" + N, vez >= 3 ? "nao" : Date.now()) };
}
if (window.__PRONTO__) setTimeout(convite, 900); else addEventListener("central-pronta", () => setTimeout(convite, 900));
if (G.tab === "lig") window.LigPainel();
})();
