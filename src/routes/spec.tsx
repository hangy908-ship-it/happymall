import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowDownLeft, ArrowUpRight, Bell, ChevronLeft, ChevronRight, CircleHelp,
  Copy, Gift, Home, Menu, Search, Share2, ShieldCheck, ShoppingBag, Star,
  Ticket, Wallet, Gamepad2, History, UserRound, Check, Globe2, Languages, type LucideIcon
} from "lucide-react";

export const Route = createFileRoute("/spec")({ component: PreviewPage });

type Page =
  | "home" | "shop" | "product" | "activity" | "share" | "me"
  | "lobby" | "redblue" | "gameHistory" | "wallet" | "deposit" | "withdraw"
  | "balanceRedeem" | "pointsRedeem" | "records";

const pageNames: Record<Page, string> = {
  home: "首页", shop: "礼品卡商城", product: "商品详情", activity: "活动中心",
  share: "分享推广", me: "个人中心", lobby: "游戏大厅", redblue: "红蓝竞技桌",
  gameHistory: "游戏记录", wallet: "账户余额", deposit: "游戏充值",
  withdraw: "游戏提款", balanceRedeem: "余额兑换礼品卡",
  pointsRedeem: "积分兑换礼品卡", records: "资金及兑换记录"
};

const categories = ["热门推荐", "本地钱包", "国际礼品卡", "游戏点卡"];
const products = [
  { id: "apple", name: "Apple Gift Card", region: "美国区", face: "$10 · $25 · $50 · $100", price: "按商品价格结算", color: "apple", logo: "/brands/apple.svg" },
  { id: "google", name: "Google Play", region: "美国区", face: "$10 · $25 · $50", price: "按商品价格结算", color: "google", logo: "/brands/googleplay.svg" },
  { id: "steam", name: "Steam Wallet", region: "全球 / 指定区", face: "$20 · $50 · $100", price: "按商品价格结算", color: "steam", logo: "/brands/steam.svg" },
  { id: "true", name: "TrueMoney", region: "泰国区", face: "฿100 · ฿300 · ฿500", price: "按实时汇率报价", color: "true", logo: "https://cdn.simpleicons.org/truemoney/FF6E00" },
  { id: "dana", name: "DANA Wallet", region: "印度尼西亚", face: "Rp50K · Rp100K", price: "按实时汇率报价", color: "dana", logo: "https://cdn.simpleicons.org/dana/118EEA" },
  { id: "momo", name: "MoMo Wallet", region: "越南区", face: "₫100K · ₫200K", price: "按实时汇率报价", color: "momo", logo: "https://cdn.simpleicons.org/momo/AF2070" },
  { id: "amazon", name: "Amazon Gift Card", region: "美国区", face: "$10 · $25 · $50 · $100", price: "按商品价格结算", color: "amazon", logo: "https://cdn.simpleicons.org/amazon/FF9900" },
  { id: "netflix", name: "Netflix Gift Card", region: "美国区", face: "$15 · $30 · $60", price: "按商品价格结算", color: "netflix", logo: "https://cdn.simpleicons.org/netflix/E50914" }
];

const heroSlides = [
  { eyebrow: "NEW MEMBER BENEFITS", title: "注册领取新手奖励", description: "新用户奖励与领取条件，一页了解", action: "查看注册奖励", page: "activity" as Page },
  { eyebrow: "EVENTS & REWARDS", title: "活动奖励持续更新", description: "查看当前活动、参与条件与奖励规则", action: "浏览活动", page: "activity" as Page },
  { eyebrow: "PLAY & REDEEM", title: "了解玩法，兑换好礼", description: "先了解游戏规则，再查看礼品卡兑换方式", action: "了解游戏规则", page: "lobby" as Page }
];

type RedemptionRecord = {
  id: string;
  productType: string;
  faceValue: string;
  redeemedAt: string;
  productId: string;
};

// Isolated preview robot pool: never inserted into user, wallet, points,
// commission, or financial records. The production service must use its
// own robot namespace and query only enabled, redeemable catalog items.
const robotFaces: Record<string, string[]> = {
  apple: ["$10", "$25", "$50", "$100"],
  google: ["$10", "$25", "$50"],
  steam: ["$20", "$50", "$100"],
  true: ["฿100", "฿300", "฿500"],
  dana: ["Rp50K", "Rp100K"],
  momo: ["₫100K", "₫200K"],
  amazon: ["$10", "$25", "$50", "$100"],
  netflix: ["$15", "$30", "$60"],
};
const robotId = (n: number) => String(62000000 + n * 137 + (n % 7) * 19);
const robotPool: RedemptionRecord[] = Array.from({ length: 72 }, (_, index) => {
  const product = products[(index * 5 + Math.floor(index / 3)) % products.length];
  const faces = robotFaces[product.id] ?? product.face.split(" · ");
  const minutesAgo = 3 + ((index * 17 + Math.floor(index / 4) * 11) % 720);
  const redeemedAt = new Date(Date.now() - minutesAgo * 60_000);
  const faceValue = faces[(index * 3 + Math.floor(index / 5)) % faces.length];
  return {
    id: robotId(index + 1),
    productType: product.name,
    faceValue,
    redeemedAt: redeemedAt.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false }),
    productId: product.id,
  };
});
function shuffleRobotPool(source: RedemptionRecord[]) {
  const shuffled = source.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
const brandShowcase = [
  { name: "Binance", logo: "https://cdn.simpleicons.org/binance/F0B90B" },
  { name: "Google", logo: "https://cdn.simpleicons.org/google/4285F4" },
  { name: "Apple", logo: "/brands/apple.svg" },
];


function PreviewPage() {
  const [page, setPage] = useState<Page>("home");
  const [category, setCategory] = useState(0);
  const [product, setProduct] = useState(products[0]);
  const [face, setFace] = useState("$50");
  const [redeemMode, setRedeemMode] = useState<"balance" | "points">("balance");
  const [recordTab, setRecordTab] = useState("全部");
  const [showNotice, setShowNotice] = useState(false);
  const [copied, setCopied] = useState(false);
  const [demoChoice, setDemoChoice] = useState<"red" | "blue">("red");
  const [language, setLanguage] = useState("简体中文");
  const [languageOpen, setLanguageOpen] = useState(false);
  const [heroSlide, setHeroSlide] = useState(0);
  const [robotRecords, setRobotRecords] = useState<RedemptionRecord[]>(() => robotPool.slice(0, 5));
  useEffect(() => {
    let queue = shuffleRobotPool(robotPool);
    let cursor = 5;
    const timer = window.setInterval(() => {
      if (cursor >= queue.length) { queue = shuffleRobotPool(robotPool); cursor = 0; }
      const next = queue.slice(cursor, cursor + 1);
      cursor += 1;
      setRobotRecords((current) => [...next, ...current.filter((row) => row.id !== next[0]?.id)].slice(0, 5));
    }, 4200);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => { const timer = window.setInterval(() => setHeroSlide(current => (current + 1) % heroSlides.length), 6500); return () => window.clearInterval(timer); }, []);
  const activeHero = heroSlides[heroSlide];
  useEffect(() => { const saved = window.localStorage.getItem("hm-language"); if (saved) setLanguage(saved); }, []);
  const chooseLanguage = (next: string) => { setLanguage(next); window.localStorage.setItem("hm-language", next); setLanguageOpen(false); };
  const go = (next: Page) => { setPage(next); setShowNotice(false); };
  const back = () => go(page === "product" ? "shop" : page === "redblue" || page === "gameHistory" ? "lobby" : "me");
  const openProduct = (p: typeof products[number], mode: "balance" | "points" = "balance") => { setProduct(p); setFace(p.face.split(" · ")[0]); setRedeemMode(mode); go("product"); };
  const bottom = ["home", "shop", "activity", "share", "me"].includes(page);
  const title = pageNames[page];

  const ProductTile = ({ p }: { p: typeof products[number] }) => (
    <button className="hm-product" onClick={() => openProduct(p, page === "pointsRedeem" ? "points" : "balance")}>
      <span className="hm-brand hm-brand-image"><img src={p.logo} alt={p.name} loading="lazy"/></span>
      <span className="hm-product-copy"><b>{p.name}</b><small>{p.region}</small><small>{p.face}</small></span>
      <ChevronRight size={17} />
    </button>
  );

  const MoneyAction = ({ icon: Icon, label, sub, onClick }: { icon: LucideIcon; label: string; sub: string; onClick: () => void }) => (
    <button className="hm-action" onClick={onClick}><span className="hm-action-icon"><Icon size={19}/></span><span><b>{label}</b><small>{sub}</small></span><ChevronRight size={17}/></button>
  );

  return (
    <div className="hm-preview">
      <div className="hm-preview-top">
        <div><span className="hm-preview-eyebrow">HAPPY MALL · MOBILE EXPERIENCE</span><b>手机端 UI 预览</b></div>
        <button className="hm-preview-close" onClick={() => setShowNotice(!showNotice)}><CircleHelp size={17}/></button>
      </div>
      <div className="hm-screen">
        <header className="hm-header">
          {page === "home" ? <div className="hm-logo"><span className="hm-logo-mark">h</span><span>Happy <b>Mall</b></span></div> : <button className="hm-back" onClick={back}><ChevronLeft size={21}/></button>}
          {page !== "home" && <div className="hm-header-title">{title}</div>}
          {page === "home" ? <div className="hm-home-tools">
            <button className="hm-balance-chip" onClick={() => go("wallet")}><Wallet size={14}/><span><small>可用余额</small><b>— <i>USDT</i></b></span></button>
            <div className="hm-language-wrap"><button className="hm-language-button" onClick={() => setLanguageOpen(!languageOpen)}><Languages size={16}/><span>{language === "简体中文" ? "中文" : language}</span></button>{languageOpen && <div className="hm-language-menu">{["简体中文","English","ไทย","Bahasa Indonesia","Tiếng Việt"].map(item => <button key={item} className={language===item?"active":""} onClick={() => chooseLanguage(item)}>{item}{language===item && <Check size={13}/>}</button>)}</div>}</div>
          </div> : <button className="hm-header-icon" onClick={() => go("records")}><Bell size={18}/><i/></button>}
        </header>

        {showNotice && <div className="hm-note"><b>原型预览说明</b><p>当前页面用于确认视觉、布局和跳转关系。金额、活动和游戏桌面均为演示内容，不代表真实交易、实时赔率或实际游戏结果。</p></div>}

        <main className="hm-body" key={page}>
          {page === "home" && <>
            <div className={"hm-banner hm-home-hero hm-home-slide-" + heroSlide}><div className="hm-banner-glow"/><small>{activeHero.eyebrow}</small><h2>{activeHero.title}</h2><p>{activeHero.description}</p><button onClick={() => go(activeHero.page)}>{activeHero.action} <ChevronRight size={14}/></button><span className="hm-banner-stamp">HAPPY<br/>MALL</span><div className="hm-banner-pagination">{heroSlides.map((slide,index)=><button key={slide.eyebrow} aria-label={"切换到第" + (index+1) + "张活动轮播"} className={heroSlide===index?"active":""} onClick={() => setHeroSlide(index)}/>)}</div></div>
            <section className="hm-home-section hm-rewards-section">
              <div className="hm-section-head hm-feed-heading">
                <div><small>LIVE REDEMPTIONS</small><h3>实时兑换奖励</h3></div>
              </div>
              <div className="hm-feed-window">
                <div className="hm-feed-columns" aria-hidden="true">
                  <span>用户 ID</span><span>礼品卡种类</span><span>面值</span><span>兑换时间</span>
                </div>
                <div className="hm-feed-records">
                  {robotRecords.map((item) => (
                    <div className="hm-feed-row" key={item.id}>
                      <b className="hm-feed-id">{item.id}</b>
                      <span className="hm-feed-product">{item.productType}</span>
                      <strong>{item.faceValue}</strong>
                      <time>{item.redeemedAt}</time>
                    </div>
                  ))}
                </div>
              </div>
            </section>
            <section className="hm-home-section hm-popular-section">
              <div className="hm-section-head">
                <div><small>POPULAR GIFT CARDS</small><h3>热门礼品卡</h3></div>
                <button onClick={() => go("shop")}>全部商品 <ChevronRight size={14}/></button>
              </div>
              <div className="hm-home-product-grid">
                {products.slice(0,4).map(p => (
                  <button className="hm-home-product" key={p.id} onClick={() => openProduct(p)}>
                    <span className="hm-home-product-brand hm-brand-image"><img src={p.logo} alt={p.name} loading="lazy"/></span>
                    <span className="hm-home-product-name"><b>{p.name}</b><small>{p.region}</small></span>
                    <span className="hm-home-product-face"><small>可选面值</small><b>{p.face}</b></span>
                  </button>
                ))}
              </div>
            </section>
            <section className="hm-home-section hm-brand-showcase">
              <div className="hm-section-head">
                <div><small>BRAND SHOWCASE</small><h3>品牌展示</h3></div>
              </div>
              <div className="hm-brand-showcase-logos">
                {brandShowcase.map((brand) => (
                  <div className="hm-brand-showcase-item" key={brand.name}>
                    <img src={brand.logo} alt={brand.name + " 品牌标志"} loading="lazy"/>
                    <span>{brand.name}</span>
                  </div>
                ))}
              </div>
            </section>
          </>}

          {page === "shop" && <>
            <div className="hm-page-intro"><small>THE GIFT COLLECTION</small><h1>挑选你的<br/><em>心仪好礼</em></h1><p>按使用地区选择，兑换前请核对适用区域。</p></div>
            <div className="hm-search"><Search size={17}/><span>搜索品牌、礼品卡或地区</span><Menu size={17}/></div>
            <div className="hm-category-strip">{categories.map((c,i)=><button key={c} className={category===i?"active":""} onClick={()=>setCategory(i)}>{c}</button>)}</div>
            <div className="hm-region"><Globe2 size={15}/><span>推荐地区</span><b>美国</b><ChevronRight size={14}/></div>
            <button className="hm-shop-game-link" onClick={() => go("lobby")}><span><Gamepad2 size={17}/></span><div><b>探索游戏大厅</b><small>独立游戏空间 · 规则与风险说明</small></div><ChevronRight size={16}/></button>
            <div className="hm-product-list">{(category===0?products:category===1?products.filter(p=>["true","dana","momo"].includes(p.id)):category===2?products.filter(p=>["apple","google"].includes(p.id)):products.filter(p=>["steam"].includes(p.id))).map(p=><ProductTile key={p.id} p={p}/>)}</div>
            <p className="hm-footnote">商品展示、库存与两种兑换入口由商品状态分别控制。</p>
          </>}

          {page === "product" && <>
            <div className="hm-product-hero"><span className="hm-brand hm-brand-xl hm-brand-image"><img src={product.logo} alt={product.name} loading="lazy"/></span><div className="hm-product-glow"/></div>
            <div className="hm-detail-title"><small>{product.region} · DIGITAL GIFT CARD</small><h1>{product.name}</h1><p>电子兑换卡 · 适用地区以商品说明为准</p></div>
            <div className="hm-panel"><div className="hm-panel-head"><b>选择礼品卡面值</b><small>SELECT VALUE</small></div><div className="hm-face-grid">{product.face.split(" · ").map(v=><button key={v} className={face===v?"selected":""} onClick={()=>setFace(v)}>{v}</button>)}</div><div className="hm-region-alert"><ShieldCheck size={16}/><span>请确认礼品卡地区与账户地区一致，兑换后按商品规则交付。</span></div></div>
            <div className="hm-panel"><div className="hm-panel-head"><b>选择兑换方式</b><small>REDEEM WITH</small></div><button className={"hm-method " + (redeemMode==="balance"?"selected":"")} onClick={()=>setRedeemMode("balance")}><Wallet size={18}/><span><b>账户余额兑换</b><small>使用 USDT 余额支付</small></span><i/></button><button className={"hm-method " + (redeemMode==="points"?"selected":"")} onClick={()=>setRedeemMode("points")}><Star size={18}/><span><b>积分兑换</b><small>使用可用积分兑换</small></span><i/></button><div className="hm-price-row"><span>当前选择 · {face}</span><b>{redeemMode==="balance"?"按商品 USDT 价格结算":"按商品积分规则结算"}</b></div></div>
            <button className="hm-primary" onClick={()=>go(redeemMode==="balance"?"balanceRedeem":"pointsRedeem")}>继续兑换 <ChevronRight size={17}/></button>
          </>}

          {page === "activity" && <>
            <div className="hm-page-intro"><small>REWARDS & BENEFITS</small><h1>活动礼遇<br/><em>不定期上新</em></h1><p>查看活动规则、参与条件与奖励状态。</p></div>
            <div className="hm-campaign"><span className="hm-campaign-tag">NEW MEMBER</span><div className="hm-campaign-art">WELCOME<br/><b>GIFT</b></div><h3>新会员专属礼遇</h3><p>完成指定条件后领取奖励，具体资格与有效期以活动规则为准。</p><button onClick={()=>setShowNotice(true)}>查看活动规则 <ChevronRight size={15}/></button></div>
            <div className="hm-section-head"><div><small>REDEEM CODE</small><h3>活动兑换码</h3></div></div>
            <div className="hm-panel"><label className="hm-label">输入 6 位活动兑换码</label><input className="hm-input" placeholder="例如：A8K2P9"/><button className="hm-primary" onClick={()=>setShowNotice(true)}>验证兑换资格</button><small className="hm-muted">演示界面，不会真实发放奖励；实际兑换由服务端校验并记录。</small></div>
          </>}

          {page === "share" && <>
            <div className="hm-share-hero"><div className="hm-share-orb">✦</div><small>SHARE THE HAPPINESS</small><h1>分享快乐<br/>一起收获惊喜</h1><p>邀请好友加入 Happy Mall，奖励规则公开透明。</p></div>
            <div className="hm-invite-card"><small>YOUR INVITATION CODE</small><div><strong>HM8K2P</strong><button onClick={()=>setCopied(true)}><Copy size={16}/>{copied?"已复制":"复制"}</button></div><p>专属邀请链接 · https://happymall.example/i/HM8K2P</p></div>
            <div className="hm-section-head"><div><small>SHARE CHANNELS</small><h3>分享至社交平台</h3></div></div>
            <div className="hm-social-grid">{[
              ["facebook","Facebook","1877F2"],["youtube","YouTube","FF0033"],["x","X","111111"],
              ["whatsapp","WhatsApp","25D366"],["telegram","Telegram","26A5E4"],["line","LINE","06C755"],["zalo","Zalo","0068FF"]
            ].map(([slug,name,color])=><button key={name} onClick={()=>setShowNotice(true)}><b className="hm-social-logo"><img src={`https://cdn.simpleicons.org/${slug}/${color}`} alt="" loading="lazy"/></b><small>{name}</small></button>)}</div>
            <div className="hm-panel"><b>推广数据</b><div className="hm-stats"><div><strong>—</strong><small>邀请人数</small></div><div><strong>—</strong><small>有效好友</small></div><div><strong>—</strong><small>待结算佣金</small></div></div><small className="hm-muted">演示状态不展示虚构推广数据。</small></div>
          </>}

          {page === "me" && <>
            <div className="hm-profile"><div className="hm-avatar">H</div><div><small>HAPPY MALL MEMBER</small><h2>欢迎回来</h2><p>账户编号 HM••••86</p></div><button onClick={()=>setShowNotice(true)}><ChevronRight/></button></div>
            <div className="hm-wallet-card"><div><small>AVAILABLE BALANCE</small><span>账户可用余额</span><strong>— <i>USDT</i></strong></div><button onClick={()=>go("wallet")}>查看钱包 <ChevronRight size={15}/></button><div className="hm-wallet-bottom"><span>积分余额　—</span><span>安全账户 <ShieldCheck size={13}/></span></div></div>
            <div className="hm-section-head"><div><small>ACCOUNT SERVICES</small><h3>账户服务</h3></div></div>
            <div className="hm-menu-grid"><button onClick={()=>go("wallet")}><Wallet/><b>账户余额</b></button><button onClick={()=>go("deposit")}><ArrowDownLeft/><b>游戏充值</b></button><button onClick={()=>go("withdraw")}><ArrowUpRight/><b>游戏提款</b></button><button onClick={()=>go("records")}><History/><b>资金记录</b></button><button onClick={()=>go("balanceRedeem")}><Gift/><b>余额兑换</b></button><button onClick={()=>go("pointsRedeem")}><Star/><b>积分兑换</b></button></div>
            <div className="hm-panel hm-me-list"><button onClick={()=>go("share")}>分享推广 <ChevronRight/></button><button onClick={()=>go("activity")}>活动与奖励 <ChevronRight/></button><button onClick={()=>go("gameHistory")}>游戏记录 <ChevronRight/></button><button onClick={()=>setShowNotice(true)}>安全与帮助 <ChevronRight/></button></div>
          </>}

          {page === "lobby" && <>
            <div className="hm-lobby-hero"><small>HAPPY MALL · GAME ZONE</small><h1>游戏大厅</h1><p>规则清晰 · 信息透明 · 理性娱乐</p><span className="hm-lobby-orbit">HM<span>PLAY</span></span></div>
            <div className="hm-lobby-tabs"><button className="active">全部游戏</button><button>竞技桌</button><button>游戏说明</button></div>
            <button className="hm-game-card" onClick={()=>go("redblue")}><div className="hm-game-card-top"><span>LIVE TABLE · DEMO</span><span className="hm-demo-pill">演示桌</span></div><div className="hm-vs"><b>RED</b><i>VS</i><b>BLUE</b></div><h2>红蓝百人竞技</h2><p>两方阵营 · 回合状态 · 历史结果</p><div className="hm-game-card-foot"><span><i/>演示环境 · 不涉及真实下注</span><ChevronRight/></div></button>
            <div className="hm-panel hm-rules"><b>进入前请了解</b><p>游戏性质、参与规则、资金风险和结果说明将在游戏入口与桌面内持续展示。当前为非交易演示原型。</p><button onClick={()=>go("gameHistory")}>查看演示记录 <ChevronRight size={15}/></button></div>
          </>}

          {page === "redblue" && <>
            <div className="hm-table-head"><button onClick={back}><ChevronLeft/></button><div><small>HAPPY MALL · RED / BLUE</small><b>红蓝百人竞技桌</b></div><span className="hm-demo-pill">DEMO</span></div>
            <div className="hm-round"><small>ROUND · DEMO 0086</small><b>本局演示状态</b><span>结果未生成</span></div>
            <div className="hm-arena"><div className="hm-team red"><small>RED TEAM</small><strong>红方</strong><span>演示阵营</span></div><div className="hm-vs-large">VS</div><div className="hm-team blue"><small>BLUE TEAM</small><strong>蓝方</strong><span>演示阵营</span></div></div>
            <div className="hm-table-stats"><div><small>当前回合</small><b>演示中</b></div><div><small>结果状态</small><b>未开奖</b></div><div><small>历史样本</small><b>仅示意</b></div></div>
            <div className="hm-panel"><div className="hm-panel-head"><b>阵营展示区</b><small>INTERACTION PREVIEW</small></div><div className="hm-side-select"><button className={demoChoice==="red"?"red active": "red"} onClick={()=>setDemoChoice("red")}>红方 <Check size={15}/></button><button className={demoChoice==="blue"?"blue active":"blue"} onClick={()=>setDemoChoice("blue")}>蓝方 <Check size={15}/></button></div><p className="hm-muted">此处仅演示阵营选择与状态反馈，不提供投注、下注金额或真实资金结算操作。</p></div>
            <div className="hm-panel"><div className="hm-panel-head"><b>近期结果展示</b><small>ILLUSTRATIVE ONLY</small></div><div className="hm-history-dots"><i className="red-dot"/><i className="blue-dot"/><i className="blue-dot"/><i className="red-dot"/><i className="red-dot"/><i className="blue-dot"/><i className="red-dot"/><i className="blue-dot"/></div><small className="hm-muted">示意数据，不代表真实开奖记录。</small></div>
            <div className="hm-risk"><ShieldCheck size={16}/><span>游戏性质与风险提示：结果具有不确定性，可能产生资金损失。请先阅读完整规则并遵守当地法律要求。</span></div>
          </>}

          {page === "gameHistory" && <>
            <div className="hm-page-intro"><small>GAME ACTIVITY</small><h1>游戏记录</h1><p>按回合查看历史状态与结果说明。</p></div>
            <div className="hm-tabs">{["全部","已结束","进行中"].map(t=><button className={recordTab===t?"active":""} onClick={()=>setRecordTab(t)} key={t}>{t}</button>)}</div>
            <div className="hm-empty-state"><History size={28}/><b>暂无可展示的真实记录</b><p>演示数据与正式游戏记录分开展示，不会混合。</p></div>
          </>}

          {page === "wallet" && <>
            <div className="hm-balance-hero"><small>MY WALLET · USDT</small><span>账户总余额</span><strong>— <i>USDT</i></strong><div className="hm-wallet-breakdown"><div><small>可用余额</small><b>— USDT</b></div><div><small>冻结金额</small><b>— USDT</b></div></div><p>统一USDT账户 · 提款申请提交后冻结，实际打款确认后扣账</p></div>
            <div className="hm-wallet-actions"><button onClick={()=>go("deposit")}><ArrowDownLeft/>充值</button><button onClick={()=>go("withdraw")}><ArrowUpRight/>提款</button><button onClick={()=>go("records")}><History/>明细</button></div>
            <div className="hm-section-head"><div><small>WALLET SERVICES</small><h3>资金业务</h3></div></div>
            <div className="hm-panel hm-action-list"><MoneyAction icon={ArrowDownLeft} label="充值" sub="充值到账后计入统一USDT余额" onClick={()=>go("deposit")}/><MoneyAction icon={ArrowUpRight} label="提款" sub="独立申请、审核；提交后冻结，打款后扣账" onClick={()=>go("withdraw")}/><MoneyAction icon={Gift} label="余额兑换礼品卡" sub="从同一USDT余额扣款，独立手续费与兑换记录" onClick={()=>go("balanceRedeem")}/><MoneyAction icon={Star} label="积分兑换" sub="积分可按后台规则兑换USDT余额或礼品卡" onClick={()=>go("pointsRedeem")}/><MoneyAction icon={History} label="资金及兑换记录" sub="按业务类型查看完整资金流水" onClick={()=>go("records")}/></div>
          </>}

          {page === "deposit" && <><div className="hm-page-intro"><small>USDT DEPOSIT</small><h1>游戏充值</h1><p>向平台账户充值 USDT，到账后计入统一账户余额。</p></div><div className="hm-panel"><label className="hm-label">充值网络</label><div className="hm-face-grid"><button className="selected">TRC20</button><button>BEP20</button><button>ERC20</button></div><label className="hm-label">充值金额（USDT）</label><input className="hm-input" placeholder="输入充值金额"/><div className="hm-address"><small>充值地址 · 演示占位</small><b>真实地址将在安全环境加载</b><button onClick={()=>setShowNotice(true)}><Copy size={14}/>复制地址</button></div><div className="hm-region-alert"><ShieldCheck size={16}/>请核对网络与地址，链上转账不可撤销。</div><button className="hm-primary" onClick={()=>setShowNotice(true)}>查看充值记录</button></div><p className="hm-muted">当前为 UI 原型，不生成充值地址、不发起链上交易。</p></>}

          {page === "withdraw" && <><div className="hm-page-intro"><small>USDT WITHDRAWAL</small><h1>游戏提款</h1><p>提交后进入审核流程，处理状态可在提款记录中查询。</p></div><div className="hm-panel"><label className="hm-label">提款网络</label><div className="hm-face-grid"><button className="selected">TRC20</button><button>BEP20</button><button>ERC20</button></div><label className="hm-label">提款地址</label><input className="hm-input" placeholder="输入或选择已绑定地址"/><label className="hm-label">提款金额（USDT）</label><input className="hm-input" placeholder="输入金额"/><div className="hm-price-row"><span>提款手续费</span><b>按后台独立规则计算</b></div><div className="hm-price-row"><span>预计到账</span><b>提交前显示费用及净到账金额</b></div><div className="hm-price-row"><span>可用余额</span><b>— USDT</b></div><button className="hm-primary" onClick={()=>setShowNotice(true)}>提交提款申请</button></div><div className="hm-panel hm-withdraw-flow"><b>提款处理流程</b><div><i>01</i><span><strong>提交申请</strong><small>对应金额先冻结，不立即扣除</small></span></div><div><i>02</i><span><strong>后台审核</strong><small>审核通过后保持冻结，等待实际打款</small></span></div><div><i>03</i><span><strong>打款确认</strong><small>确认成功后正式扣账；拒绝或失败则解冻</small></span></div></div><div className="hm-risk"><ShieldCheck size={16}/>提款手续费独立配置；提款记录与余额兑换记录分开管理。</div></>}

          {page === "balanceRedeem" && <><div className="hm-page-intro"><small>BALANCE REDEMPTION</small><h1>余额兑换<br/><em>礼品卡</em></h1><p>使用 USDT 账户余额兑换可用商品。</p></div><div className="hm-redemption-switch"><button className="active" onClick={()=>setRedeemMode("balance")}>余额兑换</button><button onClick={()=>go("pointsRedeem")}>积分兑换</button></div><div className="hm-balance-strip"><span>统一账户可用余额</span><b>— USDT</b></div><div className="hm-panel hm-fee-summary"><div><span>兑换手续费</span><b>按余额兑换独立规则计算</b></div><div><span>最终扣除金额</span><b>提交前显示商品金额 + 手续费</b></div></div><div className="hm-product-list">{products.slice(0,4).map(p=><ProductTile key={p.id} p={p}/>)}</div><div className="hm-risk"><ShieldCheck size={16}/>余额兑换从统一USDT钱包扣款；手续费独立配置，兑换业务单独生成记录。</div></>}

          {page === "pointsRedeem" && <><div className="hm-page-intro"><small>POINTS REDEMPTION</small><h1>积分兑换<br/><em>礼品卡</em></h1><p>使用平台积分兑换符合条件的礼品卡。</p></div><div className="hm-redemption-switch"><button onClick={()=>go("balanceRedeem")}>余额兑换</button><button className="active">积分兑换</button></div><div className="hm-balance-strip points"><span>可用积分</span><b>— PTS</b></div><div className="hm-panel hm-points-target"><b>选择积分兑换类型</b><div><button className="selected" onClick={()=>setShowNotice(true)}>兑换USDT余额</button><button onClick={()=>setShowNotice(true)}>兑换礼品卡</button></div><small>兑换比例、所需积分、可兑换金额及商品面值均由后台规则配置，前端动态读取。</small></div><div className="hm-panel hm-fee-summary"><div><span>积分兑换礼品卡手续费</span><b>按独立规则计算</b></div><div><span>积分兑换USDT</span><b>按后台兑换比例及配置规则</b></div></div><div className="hm-product-list">{products.slice(1,5).map(p=><ProductTile key={p.id} p={p}/>)}</div><div className="hm-risk"><Star size={16}/>积分兑换独立扣减积分、独立记入积分流水；兑换USDT时另生成统一钱包入账流水。</div></>}

          {page === "records" && <><div className="hm-page-intro"><small>ACCOUNT STATEMENTS</small><h1>资金及兑换记录</h1><p>每类业务独立记录，状态与账务明细可追溯。</p></div><div className="hm-record-cats">{["全部","充值","提款","余额兑换","积分兑换","游戏账务","注册/游戏奖励","推广佣金"].map(t=><button className={recordTab===t?"active":""} key={t} onClick={()=>setRecordTab(t)}>{t}</button>)}</div><div className="hm-ledger-note"><b>统一资金账本</b><span>每笔记录展示业务类型、业务编号、变动金额、变动前后余额、状态与时间；奖励来源、提款、余额兑换、积分兑换分别筛选。</span></div><div className="hm-empty-state"><History size={28}/><b>暂无{recordTab==="全部"?"资金及兑换":recordTab}记录</b><p>真实记录产生后，将展示时间、业务编号、金额、状态与账务关联。</p></div></>}
        </main>

        {bottom && <nav className="hm-bottom-nav">{(["home","shop","activity","share","me"] as Page[]).map((p,i)=>{const icons=[Home,ShoppingBag,Ticket,Share2,UserRound];const labels=["首页","商城","活动","分享","我的"];const Icon=icons[i];return <button key={p} className={page===p?"active":""} onClick={()=>go(p)}><Icon size={19}/><span>{labels[i]}</span></button>;})}</nav>}
      </div>
      <div className="hm-preview-caption"><span><i/> 可交互页面原型</span><span>共 15 个页面 · 点击入口切换</span></div>
      {showNotice && <div className="hm-toast" role="status">这是交互原型，尚未连接真实资金或游戏服务。</div>}
    </div>
  );
}
