"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, CircleHelp, Clipboard, MessageCircle, RefreshCw, Search, Send, Sparkles } from "lucide-react";

type CustomerQuestion = {
  id: number | string;
  productName?: string;
  userName?: string;
  status?: string;
  text?: string;
  imageUrl?: string;
  createdDate?: number;
};
type Props = {
  questions: CustomerQuestion[];
  busy: string;
  onRefresh: () => void;
  onSend: (question: CustomerQuestion, reply: string) => void;
};

type Topic = "Memnuniyet ve teşekkür" | "Öğütüm ve makine" | "Ürün bilgisi" | "Sipariş ve kargo" | "Diğer";
const ORDER_NUMBER = /\b\d{8,14}\b/;
const MACHINE_WORDS = /\b(delonghi|philips|siemens|arçelik|beko|krups|nespresso|sage|breville|gaggia|la marzocco|rocket|rancilio|fakir|karaca|grundig|melitta|jura|mokapot|moka pot|cezve|espresso makinesi|filtre kahve makinesi)\b/i;
const GRIND_WORDS = /\b(espresso|filtre|filter|v60|chemex|french press|frenç pres|moka pot|mokapot|ince çekim|kalın çekim|öğütüm|öğütülmüş)\b/i;
const COMPATIBILITY_WORDS = /\b(uygun mu|uyumlu mu|olur mu|kullanabilir miyim|kullanılır mı|makinemde olur mu)\b/i;
const EXPLICIT_GRIND_REQUEST = /(öğüt(?:üm|ül|ür|ülmüş|ülmesini|ülerek)?|çekim|çekebilir misiniz|espresso için çek|filtre için çek|(?:espresso|filtre|v60|chemex|french press|moka pot) için (?:öğüt|çek))/i;
const APPRECIATION_WORDS = /(teşekkür|memnun|tercih ettiğim|tercihiniz|güven|hediye|gülümseme|iyi ki|harika|çok mutlu|değerli işletme|takdir)/i;

function detectTopic(text: string): Topic {
  if (APPRECIATION_WORDS.test(text) && !EXPLICIT_GRIND_REQUEST.test(text) && !COMPATIBILITY_WORDS.test(text)) return "Memnuniyet ve teşekkür";
  if (GRIND_WORDS.test(text) || COMPATIBILITY_WORDS.test(text) || MACHINE_WORDS.test(text)) return "Öğütüm ve makine";
  if (/kargo|teslimat|sipariş|nerede|takip|gecik|gönder/i.test(text)) return "Sipariş ve kargo";
  if (/tat|aroma|asid|ekşi|sert|yumuşak|kafein|menşei|ülke|çekirdek|kavurma|tazelik/i.test(text)) return "Ürün bilgisi";
  return "Diğer";
}

function makeDraft(question: CustomerQuestion, topic: Topic, isFollowUp = false): string {
  const text = String(question.text || "");
  const orderNumber = text.match(ORDER_NUMBER)?.[0];
  const hasMachine = MACHINE_WORDS.test(text);
  const asksCompatibility = COMPATIBILITY_WORDS.test(text);
  const asksGrind = EXPLICIT_GRIND_REQUEST.test(text) && !asksCompatibility;
  let body = "";

  if (topic === "Memnuniyet ve teşekkür") {
    body = "Bu güzel sözleriniz bizi gerçekten çok mutlu etti. Bize duyduğunuz güven ve desteğiniz için gönülden teşekkür ederiz. Hediyemizi beğenmenize ayrıca sevindik. Tatlı espresso sevginizi ve kahvelerimizi keşfetmenizi bizimle paylaşmanız bizim için çok kıymetli. İyi ki varsınız.";
  } else if (topic === "Öğütüm ve makine") {
    if (asksCompatibility) {
      body = hasMachine
        ? "Belirttiğiniz makinenin marka ve modeline göre uyumluluğu kontrol ederek sizi doğru yönlendirmek isteriz. Sipariş numaranızı paylaşabilir misiniz?"
        : "Kahvenin makinenizle uyumluluğunu doğru kontrol edebilmemiz için makinenizin marka ve modelini, ayrıca sipariş numaranızı bizimle paylaşabilir misiniz?";
    } else if (asksGrind) {
      const method = /espresso/i.test(text) ? "espresso" : /v60|chemex|filtre|filter/i.test(text) ? "filtre" : /french press|frenç pres/i.test(text) ? "French Press" : /moka/i.test(text) ? "Moka pot" : "belirttiğiniz demleme yöntemi";
      body = orderNumber
        ? `Öğütüm talebinizi ${method} için not ettik. Kahveniz, siparişiniz hazırlanırken belirttiğiniz demleme yöntemine uygun şekilde öğütülecektir.`
        : `Talebinizi ${method} öğütüm olarak not edebilmemiz için sipariş numaranızı bizimle paylaşabilir misiniz?`;
    } else if (orderNumber) {
      body = "Sipariş numaranızı aldık. Makinenize uygun öğütüm konusunda doğru yönlendirme yapabilmemiz için kullandığınız makinenin marka ve modelini de paylaşabilir misiniz?";
    } else if (hasMachine) {
      body = "Makine bilginizi not ettik. Siparişinizi kontrol edip size doğru yönlendirme yapabilmemiz için sipariş numaranızı paylaşabilir misiniz?";
    } else {
      body = "Size doğru yardımcı olabilmemiz için sipariş numaranızı ve kullandığınız kahve makinesinin marka-model bilgisini bizimle paylaşabilir misiniz?";
    }
  } else if (topic === "Sipariş ve kargo") {
    body = orderNumber
      ? `${orderNumber} numaralı siparişinizle ilgili kontrol sağlayabilmemiz için talebinizi aldık. Gerekli incelemeyi yaparak size yardımcı olacağız.`
      : "Siparişinizi kontrol edebilmemiz için sipariş numaranızı bizimle paylaşabilir misiniz?";
  } else if (topic === "Ürün bilgisi") {
    body = "Sorunuz için teşekkür ederiz. Size en doğru bilgiyi verebilmemiz adına merak ettiğiniz kahvenin adını ve öğrenmek istediğiniz detayı bizimle paylaşabilir misiniz?";
  } else {
    body = "Sorunuz için teşekkür ederiz. Size doğru ve eksiksiz yardımcı olabilmemiz için merak ettiğiniz konuyu biraz daha detaylandırabilir misiniz?";
  }

  const greeting = isFollowUp ? "" : "Merhaba Kahve Sever, ";
  return `${greeting}${body} Keyifle tüketmenizi diler, iyi günler dileriz. Gülümsemeniz daima kahvelerimiz gibi taze olması dileğiyle...`;
}

export default function CustomerQuestionDesk({ questions, busy, onRefresh, onSend }: Props) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | Topic>("all");
  const [topics, setTopics] = useState<Record<string, Topic>>({});
  const [replyStages, setReplyStages] = useState<Record<string, "first" | "followup">>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState("");
  const filtered = useMemo(() => questions.filter((q) => {
    const topic = topics[String(q.id)] || detectTopic(String(q.text || ""));
    const matchTopic = filter === "all" || topic === filter;
    const needle = search.toLocaleLowerCase("tr-TR");
    return matchTopic && (!needle || `${q.productName || ""} ${q.userName || ""} ${q.text || ""}`.toLocaleLowerCase("tr-TR").includes(needle));
  }), [questions, search, filter, topics]);

  function updateTopic(id: string, topic: Topic) {
    setTopics((current) => ({ ...current, [id]: topic }));
    const q = questions.find((item) => String(item.id) === id);
    if (q) {
      const stage = replyStages[id] || (topic === "Memnuniyet ve teşekkür" ? "followup" : "first");
      setReplyStages((current) => ({ ...current, [id]: stage }));
      setDrafts((current) => ({ ...current, [id]: makeDraft(q, topic, stage === "followup") }));
    }
  }
  function generate(q: CustomerQuestion) {
    const id = String(q.id);
    const topic = topics[id] || detectTopic(String(q.text || ""));
    const stage = replyStages[id] || (topic === "Memnuniyet ve teşekkür" ? "followup" : "first");
    setTopics((current) => ({ ...current, [id]: topic }));
    setReplyStages((current) => ({ ...current, [id]: stage }));
    setDrafts((current) => ({ ...current, [id]: makeDraft(q, topic, stage === "followup") }));
  }
  async function copy(id: string) {
    const draft = drafts[id] || "";
    try { await navigator.clipboard.writeText(draft); setCopied(id); window.setTimeout(() => setCopied((current) => current === id ? "" : current), 1600); }
    catch { setCopied(""); }
  }

  return (
    <section className="questionDesk">
      <div className="qdIntro">
        <div><small>TRENDYOL · FOR COFFEE CUSTOMER CARE</small><h2>Müşteri iletişim merkezi</h2><p>Soruyu incele, uygun yanıt taslağını oluştur, düzenle ve son kontrolün ardından gönder.</p></div>
        <button className="qdRefresh" onClick={onRefresh} disabled={!!busy}><RefreshCw size={16}/>{busy === "questions" ? "Yükleniyor…" : "Soruları yenile"}</button>
      </div>
      <div className="qdToolbar">
        <label className="qdSearch"><Search size={16}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Müşteri, ürün veya soru ara"/></label>
        <label className="qdFilter"><span>Konu</span><select value={filter} onChange={(e) => setFilter(e.target.value as "all" | Topic)}><option value="all">Tüm konular</option><option>Memnuniyet ve teşekkür</option><option>Memnuniyet ve teşekkür</option><option>Memnuniyet ve teşekkür</option><option>Öğütüm ve makine</option><option>Ürün bilgisi</option><option>Sipariş ve kargo</option><option>Diğer</option></select><ChevronDown size={14}/></label>
        <span className="qdCount">{filtered.length} / {questions.length} soru</span>
      </div>
      {filtered.length ? <div className="qdList">{filtered.map((q) => {
        const id = String(q.id);
        const topic = topics[id] || detectTopic(String(q.text || ""));
        const defaultStage = replyStages[id] || (topic === "Memnuniyet ve teşekkür" ? "followup" : "first");
        const draft = drafts[id] || "";
        return <article className="qdCard" key={id}>
          <div className="qdQuestion">
            <div className="qdCustomer"><span className="qdAvatar">{String(q.userName || "M").slice(0,1).toLocaleUpperCase("tr-TR")}</span><div><b>{q.userName || "Trendyol müşterisi"}</b><small>{q.productName || "Ürün bilgisi yok"} · {q.status || "Yanıt bekliyor"}</small></div><span className="qdPending">YANIT BEKLİYOR</span></div>
            <p>{q.text || "Soru metni bulunamadı."}</p>
            {q.imageUrl && <a href={q.imageUrl} target="_blank" rel="noreferrer">Müşteri görselini aç</a>}
          </div>
          <div className="qdComposer">
            <div className="qdComposerHead"><b><MessageCircle size={15}/> Yanıt asistanı</b><span>Ön taslak · göndermeden önce kontrol edin</span></div>
            <div className="qdControls"><label>Konu seçimi<select value={topic} onChange={(e) => updateTopic(id, e.target.value as Topic)}><option>Öğütüm ve makine</option><option>Ürün bilgisi</option><option>Sipariş ve kargo</option><option>Diğer</option></select></label><label>Yanıtın aşaması<select value={defaultStage} onChange={(e) => { const stage = e.target.value as "first" | "followup"; setReplyStages((current) => ({ ...current, [id]: stage })); setDrafts((current) => ({ ...current, [id]: makeDraft(q, topic, stage === "followup") })); }}><option value="first">İlk yanıt · selamlama kullan</option><option value="followup">Konuşma devamı · doğrudan konuya gir</option></select></label><button className="qdGenerate" onClick={() => generate(q)}><Sparkles size={15}/> Yanıt taslağı oluştur</button></div>
            <textarea value={draft} onChange={(e) => setDrafts((current) => ({ ...current, [id]: e.target.value }))} rows={4} maxLength={2000} placeholder="Taslak oluştur düğmesiyle öneri hazırlayın veya yanıtınızı buraya yazın."/>
            <div className="qdComposerFoot"><small>{draft.length}/2000 · Tek paragraf önerilir</small><div><button className="qdCopy" onClick={() => copy(id)} disabled={!draft.trim()}><Clipboard size={14}/>{copied === id ? "Kopyalandı" : "Kopyala"}</button><button className="qdSend" onClick={() => onSend(q, draft)} disabled={!!busy || q.status !== "WAITING_FOR_ANSWER" || draft.trim().length < 10 || draft.length > 2000}>{busy === "answer-" + id ? "Gönderiliyor…" : <><Send size={14}/> Trendyol'a gönder</>}</button></div></div>
          </div>
        </article>;
      })}</div> : <div className="qdEmpty"><CircleHelp size={24}/><b>{questions.length ? "Bu filtrede soru bulunamadı" : "Yanıt bekleyen soru bulunmuyor"}</b><span>{questions.length ? "Arama veya konu filtresini değiştirebilirsiniz." : "Yeni soruları görmek için Soruları yenile düğmesini kullanın."}</span></div>}
      <p className="qdNotice">Yanıt taslakları otomatik olarak müşteriye gönderilmez. Göndermeden önce ürün, sipariş ve makine bilgilerini doğrulayın. Taslak üretimi kural tabanlıdır; doğrulanmamış stok, kargo veya uyumluluk bilgisi uydurmaz.</p>
      <style jsx>{`
        .questionDesk{display:grid;gap:15px}.qdIntro{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:22px;border:1px solid #e7e8e9;border-radius:16px;background:linear-gradient(115deg,#fff,#f7f7f5)}
        .qdIntro small{font-size:10px;letter-spacing:1.4px;color:#a18a5d;font-weight:800}.qdIntro h2{font-size:22px;margin:7px 0 5px;letter-spacing:-.7px}.qdIntro p{font-size:12px;color:#858990;margin:0;line-height:1.6}
        .qdRefresh,.qdGenerate,.qdCopy,.qdSend{display:inline-flex;align-items:center;justify-content:center;gap:7px;border-radius:9px;padding:10px 12px;font-size:11px;font-weight:700;cursor:pointer}
        .qdRefresh{background:#fff;border:1px solid #e5e7eb;color:#333;white-space:nowrap}.qdToolbar{display:flex;align-items:center;gap:10px}.qdSearch{display:flex;align-items:center;gap:8px;flex:1;padding:0 12px;border:1px solid #e5e7eb;border-radius:10px;background:#fff;color:#999}.qdSearch input{width:100%;height:40px;border:0;outline:0;background:transparent;font-size:12px;color:#333}
        .qdFilter{display:flex;align-items:center;gap:7px;padding:0 10px;border:1px solid #e5e7eb;border-radius:10px;background:#fff;font-size:10px;color:#888}.qdFilter select{height:40px;border:0;outline:0;background:transparent;color:#333;font-size:11px;appearance:none}.qdCount{font-size:10px;color:#888;white-space:nowrap}
        .qdList{display:grid;gap:13px}.qdCard{border:1px solid #e7e8e9;border-radius:15px;background:#fff;overflow:hidden}.qdQuestion{padding:16px 18px;border-bottom:1px solid #eee}.qdCustomer{display:flex;align-items:center;gap:10px}.qdAvatar{width:32px;height:32px;display:grid;place-items:center;border-radius:50%;background:#f2efe8;color:#8f7950;font-size:12px;font-weight:800}.qdCustomer>div{display:grid;gap:4px;flex:1}.qdCustomer b{font-size:11px}.qdCustomer small{font-size:10px;color:#92969b}.qdPending{font-size:9px;letter-spacing:.5px;color:#a17b3e;background:#f7f2e7;padding:6px 8px;border-radius:6px}.qdQuestion>p{font-size:13px;line-height:1.7;margin:13px 0 4px;color:#333}.qdQuestion>a{font-size:10px;color:#947c50}
        .qdComposer{padding:15px 18px;background:#fcfcfb}.qdComposerHead{display:flex;justify-content:space-between;align-items:center;gap:10px}.qdComposerHead>b{display:flex;align-items:center;gap:7px;font-size:11px}.qdComposerHead>b :global(svg){color:#a18a5d}.qdComposerHead>span{font-size:10px;color:#999}
        .qdControls{display:flex;align-items:end;justify-content:space-between;gap:12px;margin:12px 0}.qdControls label{display:grid;gap:5px;font-size:10px;color:#888}.qdControls select{min-width:170px;padding:9px;border:1px solid #e5e7eb;border-radius:8px;background:#fff;color:#333;font-size:11px}
        .qdGenerate{border:1px solid #e8e0d1;background:#f5f1e8;color:#806b45}.qdComposer textarea{width:100%;resize:vertical;min-height:95px;padding:12px;border:1px solid #e4e5e6;border-radius:9px;background:#fff;color:#303238;font:inherit;font-size:12px;line-height:1.65;outline-color:#b39a65}
        .qdComposerFoot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:10px}.qdComposerFoot>small{font-size:10px;color:#999}.qdComposerFoot>div{display:flex;gap:7px}.qdCopy{border:1px solid #e5e7eb;background:#fff;color:#555}.qdSend{border:1px solid #25272b;background:#25272b;color:#fff}.qdSend:disabled,.qdRefresh:disabled{opacity:.45;cursor:not-allowed}
        .qdEmpty{display:grid;justify-items:center;gap:7px;padding:35px 15px;border:1px dashed #ddd;border-radius:14px;color:#999;text-align:center}.qdEmpty :global(svg){color:#ad9665}.qdEmpty b{font-size:12px;color:#555}.qdEmpty span{font-size:10px}
        .qdNotice{font-size:10px;line-height:1.65;color:#999;margin:0}.qdCopy:disabled{opacity:.4;cursor:not-allowed}
        @media(max-width:620px){.qdIntro{align-items:flex-start;flex-direction:column}.qdToolbar{align-items:stretch;flex-wrap:wrap}.qdSearch{flex-basis:100%}.qdFilter{flex:1}.qdCount{align-self:center}.qdCustomer{flex-wrap:wrap}.qdPending{margin-left:42px}.qdControls{align-items:stretch;flex-direction:column}.qdControls select{width:100%}.qdGenerate{align-self:flex-start}.qdComposerHead{align-items:flex-start;flex-direction:column}.qdComposerFoot{align-items:flex-start;flex-direction:column;width:100%}.qdComposerFoot>div{width:100%}.qdComposerFoot button{flex:1}}
      `}</style>
    </section>
  );
}
