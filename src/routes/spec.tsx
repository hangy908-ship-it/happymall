import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowDownLeft, ArrowUpRight, Bell, ChevronLeft, ChevronRight, CircleHelp,
  Copy, Gift, Home, Menu, Search, Share2, ShieldCheck, ShoppingBag, Star,
  Ticket, Wallet, Gamepad2, History, UserRound, Check, Globe2, type LucideIcon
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
  { id: "apple", name: "Apple Gift Card", region: "美国区", face: "$25 · $50 · $100", price: "24.25 USDT", color: "apple", symbol: "A" },
  { id: "google", name: "Google Play", region: "美国区", face: "$10 · $25 · $50", price: "9.70 USDT", color: "google", symbol: "G" },
  { id: "steam", name: "Steam Wallet", region: "全球 / 指定区", face: "$20 · $50 · $100", price: "19.40 USDT", color: "steam", symbol: "S" },
  { id: "true", name: "TrueMoney", region: "泰国区", face: "฿100 · ฿300 · ฿500", price: "按实时汇率报价", color: "true", symbol: "T" },
  { id: "dana", name: "DANA Wallet", region: "印度尼西亚", face: "Rp50K · Rp100K", price: "按实时汇率报价", color: "dana", symbol: "D" },
  { id: "momo", name: "MoMo Wallet", region: "越南区", face: "₫100K · ₫200K", price: "按实时汇率报价", color: "momo", symbol: "M" }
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
  const go = (next: Page) => { setPage(next); setShowNotice(false); };
  const back = () => go(page === "product" ? "shop" : page === "redblue" || page === "gameHistory" ? "lobby" : "me");
  const openProduct = (p: typeof products[number], mode: "balance" | "points" = "balance") => { setProduct(p); setFace(p.face.split(" · ")[0]); setRedeemMode(mode); go("product"); };
  const bottom = ["home", "shop", "activity", "share", "me"].includes(page);

  const ProductTile = ({ p }: { p: typeof products[number] }) => (
    <button className="hm-product" onClick={() => openProduct(p, page === "pointsRedeem" ? "points" : "balance")}>
      <span className={"hm-brand hm-brand-" + p.color}>{p.symbol}</span>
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
          <button className="hm-header-icon" onClick={() => go("records")}><Bell size={18}/><i/></button>
        </header>

        {showNotice && <div className="hm-note"><b>原型预览说明</b><p>当前页面用于确认视觉、布局和跳转关系。金额、活动和游戏桌面均为演示内容，不代表真实交易、实时赔率或实际游戏结果。</p></div>}

        <main className="hm-body" key={page}>
          {page === "home" && <>
            <div className="hm-welcome"><div><small>WELCOME BACK</small><h1>发现更多<br/><em>精彩好礼</em></h1><p>礼品卡 · 数字生活 · 娱乐体验</p></div><div className="hm-orbit"><span>HM</span><i/><b/></div></div>
            <div className="hm-banner"><div className="hm-banner-glow"/><small>MEMBER EXCLUSIVE</small><h2>好礼即刻开启</h2><p>精选数字礼品卡，轻松兑换心仪好物</p><button onClick={() => go("shop")}>探索商城 <ChevronRight size={15}/></button><span className="hm-banner-stamp">HAPPY<br/>MALL</span></div>
            <div className="hm-section-head"><div><small>LIVE REDEMPTIONS</small><h3>兑换成功播报</h3></div><span className="hm-live"><i/>真实记录</span></div>
            <div className="hm-empty-feed"><span className="hm-feed-icon"><Gift size={19}/></span><div><b>等待新的兑换记录</b><small>这里只展示余额兑换成功记录</small></div><span className="hm-feed-empty">暂无</span></div>
            <div className="hm-section-head"><div><small>CURATED FOR YOU</small><h3>热门礼品卡</h3></div><button onClick={() => go("shop")}>全部商品 <ChevronRight size={14}/></button></div>
            <div className="hm-feature-grid">{products.slice(0,3).map(p => <button className="hm-feature" key={p.id} onClick={() => openProduct(p)}><span className={"hm-brand hm-brand-" + p.color}>{p.symbol}</span><b>{p.name}</b><small>{p.region}</small><strong>{p.price}</strong></button>)}</div>
            <div className="hm-game-entry" onClick={() => go("lobby")}><div className="hm-game-entry-icon"><Gamepad2 size={22}/></div><div><small>ENTERTAINMENT ZONE</small><b>探索游戏大厅</b><span>独立游戏空间 · 规则透明</span></div><ChevronRight size={19}/></div>
            <div className="hm-partners"><small>SUPPORTED BRANDS</small><div><b>APPLE</b><b>Google Play</b><b>STEAM</b><b>Xbox</b></div></div>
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
            <div className="hm-product-hero"><span className={"hm-brand hm-brand-xl hm-brand-" + product.color}>{product.symbol}</span><div className="hm-product-glow"/></div>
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
            <div className="hm-social-grid">{[["f","Facebook"],["▶","YouTube"],["𝕏","X"],["◉","WhatsApp"],["➤","Telegram"],["L","LINE"],["Z","Zalo"]].map(([s,n])=><button key={n} onClick={()=>setShowNotice(true)}><b>{s}</b><small>{n}</small></button>)}</div>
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
            <div className="hm-balance-hero"><small>MY WALLET · USDT</small><span>账户可用余额</span><strong>— <i>USDT</i></strong><p>统一账户余额 · 资金变动全程留痕</p></div>
            <div className="hm-wallet-actions"><button onClick={()=>go("deposit")}><ArrowDownLeft/>充值</button><button onClick={()=>go("withdraw")}><ArrowUpRight/>提款</button><button onClick={()=>go("records")}><History/>明细</button></div>
            <div className="hm-section-head"><div><small>WALLET SERVICES</small><h3>资金业务</h3></div></div>
            <div className="hm-panel hm-action-list"><MoneyAction icon={ArrowDownLeft} label="游戏充值" sub="USDT 充值记录独立管理" onClick={()=>go("deposit")}/><MoneyAction icon={ArrowUpRight} label="游戏提款" sub="审核、处理与状态追踪" onClick={()=>go("withdraw")}/><MoneyAction icon={Gift} label="余额兑换礼品卡" sub="独立兑换记录与交付状态" onClick={()=>go("balanceRedeem")}/><MoneyAction icon={History} label="资金及兑换记录" sub="查看每一笔账户资金变动" onClick={()=>go("records")}/></div>
          </>}

          {page === "deposit" && <><div className="hm-page-intro"><small>USDT DEPOSIT</small><h1>游戏充值</h1><p>向平台账户充值 USDT，到账后计入统一账户余额。</p></div><div className="hm-panel"><label className="hm-label">充值网络</label><div className="hm-face-grid"><button className="selected">TRC20</button><button>BEP20</button><button>ERC20</button></div><label className="hm-label">充值金额（USDT）</label><input className="hm-input" placeholder="输入充值金额"/><div className="hm-address"><small>充值地址 · 演示占位</small><b>真实地址将在安全环境加载</b><button onClick={()=>setShowNotice(true)}><Copy size={14}/>复制地址</button></div><div className="hm-region-alert"><ShieldCheck size={16}/>请核对网络与地址，链上转账不可撤销。</div><button className="hm-primary" onClick={()=>setShowNotice(true)}>查看充值记录</button></div><p className="hm-muted">当前为 UI 原型，不生成充值地址、不发起链上交易。</p></>}

          {page === "withdraw" && <><div className="hm-page-intro"><small>USDT WITHDRAWAL</small><h1>游戏提款</h1><p>提交后进入审核流程，处理状态可在提款记录中查询。</p></div><div className="hm-panel"><label className="hm-label">提款网络</label><div className="hm-face-grid"><button className="selected">TRC20</button><button>BEP20</button><button>ERC20</button></div><label className="hm-label">提款地址</label><input className="hm-input" placeholder="输入或选择已绑定地址"/><label className="hm-label">提款金额（USDT）</label><input className="hm-input" placeholder="输入金额"/><div className="hm-price-row"><span>可用余额</span><b>— USDT</b></div><button className="hm-primary" onClick={()=>setShowNotice(true)}>提交提款申请</button></div><div className="hm-risk"><ShieldCheck size={16}/>提款将按规则冻结相应金额，审核拒绝或失败时按账务流程解冻。</div></>}

          {page === "balanceRedeem" && <><div className="hm-page-intro"><small>BALANCE REDEMPTION</small><h1>余额兑换<br/><em>礼品卡</em></h1><p>使用 USDT 账户余额兑换可用商品。</p></div><div className="hm-redemption-switch"><button className="active" onClick={()=>setRedeemMode("balance")}>余额兑换</button><button onClick={()=>go("pointsRedeem")}>积分兑换</button></div><div className="hm-balance-strip"><span>可用余额</span><b>— USDT</b></div><div className="hm-product-list">{products.slice(0,4).map(p=><ProductTile key={p.id} p={p}/>)}</div><div className="hm-risk"><ShieldCheck size={16}/>仅显示已开放余额兑换入口的商品。提交后生成独立余额兑换记录。</div></>}

          {page === "pointsRedeem" && <><div className="hm-page-intro"><small>POINTS REDEMPTION</small><h1>积分兑换<br/><em>礼品卡</em></h1><p>使用平台积分兑换符合条件的礼品卡。</p></div><div className="hm-redemption-switch"><button onClick={()=>go("balanceRedeem")}>余额兑换</button><button className="active">积分兑换</button></div><div className="hm-balance-strip points"><span>可用积分</span><b>— PTS</b></div><div className="hm-product-list">{products.slice(1,5).map(p=><ProductTile key={p.id} p={p}/>)}</div><div className="hm-risk"><Star size={16}/>积分兑换独立扣减积分、独立记录，不与 USDT 余额兑换混用。</div></>}

          {page === "records" && <><div className="hm-page-intro"><small>ACCOUNT STATEMENTS</small><h1>资金及兑换记录</h1><p>每类业务独立记录，状态与账务明细可追溯。</p></div><div className="hm-record-cats">{["全部","充值","提款","余额兑换","积分兑换","游戏账务","奖励","佣金"].map(t=><button className={recordTab===t?"active":""} key={t} onClick={()=>setRecordTab(t)}>{t}</button>)}</div><div className="hm-empty-state"><History size={28}/><b>暂无{recordTab==="全部"?"资金及兑换":recordTab}记录</b><p>真实记录产生后，将展示时间、业务编号、金额、状态与账务关联。</p></div></>}
        </main>

        {bottom && <nav className="hm-bottom-nav">{(["home","shop","activity","share","me"] as Page[]).map((p,i)=>{const icons=[Home,ShoppingBag,Ticket,Share2,UserRound];const Icon=icons[i];return <button key={p} className={page===p?"active":""} onClick={()=>go(p)}><Icon size={19}/><span>{pageNames[p]}</span></button>;})}</nav>}
      </div>
      <div className="hm-preview-caption"><span><i/> 可交互页面原型</span><span>共 15 个页面 · 点击入口切换</span></div>
      {showNotice && <div className="hm-toast" role="status">这是交互原型，尚未连接真实资金或游戏服务。</div>}
    </div>
  );
}import {
  ArrowDownLeft, ArrowUpRight, Bell, ChevronLeft, ChevronRight, CircleHelp,
  Copy, Gift, Home, Menu, Search, Share2, ShieldCheck, ShoppingBag, Star,
  Ticket, Wallet, Gamepad2, History, UserRound, Check, Globe2, type LucideIcon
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
  { id: "apple", name: "Apple Gift Card", region: "美国区", face: "$25 · $50 · $100", price: "24.25 USDT", color: "apple", symbol: "A" },
  { id: "google", name: "Google Play", region: "美国区", face: "$10 · $25 · $50", price: "9.70 USDT", color: "google", symbol: "G" },
  { id: "steam", name: "Steam Wallet", region: "全球 / 指定区", face: "$20 · $50 · $100", price: "19.40 USDT", color: "steam", symbol: "S" },
  { id: "true", name: "TrueMoney", region: "泰国区", face: "฿100 · ฿300 · ฿500", price: "按实时汇率报价", color: "true", symbol: "T" },
  { id: "dana", name: "DANA Wallet", region: "印度尼西亚", face: "Rp50K · Rp100K", price: "按实时汇率报价", color: "dana", symbol: "D" },
  { id: "momo", name: "MoMo Wallet", region: "越南区", face: "₫100K · ₫200K", price: "按实时汇率报价", color: "momo", symbol: "M" }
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
  const go = (next: Page) => { setPage(next); setShowNotice(false); };
  const back = () => go(page === "product" ? "shop" : page === "redblue" || page === "gameHistory" ? "lobby" : "me");
  const openProduct = (p: typeof products[number]) => { setProduct(p); setFace(p.face.split(" · ")[0]); go("product"); };
  const bottom = ["home", "shop", "activity", "share", "me"].includes(page);
  const title = pageNames[page];

  const ProductTile = ({ p }: { p: typeof products[number] }) => (
    <button className="hm-product" onClick={() => openProduct(p)}>
      <span className={"hm-brand hm-brand-" + p.color}>{p.symbol}</span>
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
          <button className="hm-header-icon" onClick={() => go("records")}><Bell size={18}/><i/></button>
        </header>

        {showNotice && <div className="hm-note"><b>原型预览说明</b><p>当前页面用于确认视觉、布局和跳转关系。金额、活动和游戏桌面均为演示内容，不代表真实交易、实时赔率或实际游戏结果。</p></div>}

        <main className="hm-body" key={page}>
          {page === "home" && <>
            <div className="hm-welcome"><div><small>WELCOME BACK</small><h1>发现更多<br/><em>精彩好礼</em></h1><p>礼品卡 · 数字生活 · 娱乐体验</p></div><div className="hm-orbit"><span>HM</span><i/><b/></div></div>
            <div className="hm-banner"><div className="hm-banner-glow"/><small>MEMBER EXCLUSIVE</small><h2>好礼即刻开启</h2><p>精选数字礼品卡，轻松兑换心仪好物</p><button onClick={() => go("shop")}>探索商城 <ChevronRight size={15}/></button><span className="hm-banner-stamp">HAPPY<br/>MALL</span></div>
            <div className="hm-section-head"><div><small>LIVE REDEMPTIONS</small><h3>兑换成功播报</h3></div><span className="hm-live"><i/>真实记录</span></div>
            <div className="hm-empty-feed"><span className="hm-feed-icon"><Gift size={19}/></span><div><b>等待新的兑换记录</b><small>这里只展示余额兑换成功记录</small></div><span className="hm-feed-empty">暂无</span></div>
            <div className="hm-section-head"><div><small>CURATED FOR YOU</small><h3>热门礼品卡</h3></div><button onClick={() => go("shop")}>全部商品 <ChevronRight size={14}/></button></div>
            <div className="hm-feature-grid">{products.slice(0,3).map(p => <button className="hm-feature" key={p.id} onClick={() => openProduct(p)}><span className={"hm-brand hm-brand-" + p.color}>{p.symbol}</span><b>{p.name}</b><small>{p.region}</small><strong>{p.price}</strong></button>)}</div>
            <div className="hm-game-entry" onClick={() => go("lobby")}><div className="hm-game-entry-icon"><Gamepad2 size={22}/></div><div><small>ENTERTAINMENT ZONE</small><b>探索游戏大厅</b><span>独立游戏空间 · 规则透明</span></div><ChevronRight size={19}/></div>
            <div className="hm-partners"><small>SUPPORTED BRANDS</small><div><b>APPLE</b><b>Google Play</b><b>STEAM</b><b>Xbox</b></div></div>
          </>}

          {page === "shop" && <>
            <div className="hm-page-intro"><small>THE GIFT COLLECTION</small><h1>挑选你的<br/><em>心仪好礼</em></h1><p>按使用地区选择，兑换前请核对适用区域。</p></div>
            <div className="hm-search"><Search size={17}/><span>搜索品牌、礼品卡或地区</span><Menu size={17}/></div>
            <div className="hm-category-strip">{categories.map((c,i)=><button key={c} className={category===i?"active":""} onClick={()=>setCategory(i)}>{c}</button>)}</div>
            <div className="hm-region"><Globe2 size={15}/><span>推荐地区</span><b>美国</b><ChevronRight size={14}/></div>
            <div className="hm-product-list">{(category===0?products:category===1?products.filter(p=>["true","dana","momo"].includes(p.id)):category===2?products.filter(p=>["apple","google"].includes(p.id)):products.filter(p=>["steam"].includes(p.id))).map(p=><ProductTile key={p.id} p={p}/>)}</div>
            <p className="hm-footnote">商品展示、库存与两种兑换入口由商品状态分别控制。</p>
          </>}

          {page === "product" && <>
            <div className="hm-product-hero"><span className={"hm-brand hm-brand-xl hm-brand-" + product.color}>{product.symbol}</span><div className="hm-product-glow"/></div>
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
            <div className="hm-social-grid">{[["f","Facebook"],["▶","YouTube"],["𝕏","X"],["◉","WhatsApp"],["➤","Telegram"],["L","LINE"],["Z","Zalo"]].map(([s,n])=><button key={n} onClick={()=>setShowNotice(true)}><b>{s}</b><small>{n}</small></button>)}</div>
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
            <div className="hm-balance-hero"><small>MY WALLET · USDT</small><span>账户可用余额</span><strong>— <i>USDT</i></strong><p>统一账户余额 · 资金变动全程留痕</p></div>
            <div className="hm-wallet-actions"><button onClick={()=>go("deposit")}><ArrowDownLeft/>充值</button><button onClick={()=>go("withdraw")}><ArrowUpRight/>提款</button><button onClick={()=>go("records")}><History/>明细</button></div>
            <div className="hm-section-head"><div><small>WALLET SERVICES</small><h3>资金业务</h3></div></div>
            <div className="hm-panel hm-action-list"><MoneyAction icon={ArrowDownLeft} label="游戏充值" sub="USDT 充值记录独立管理" onClick={()=>go("deposit")}/><MoneyAction icon={ArrowUpRight} label="游戏提款" sub="审核、处理与状态追踪" onClick={()=>go("withdraw")}/><MoneyAction icon={Gift} label="余额兑换礼品卡" sub="独立兑换记录与交付状态" onClick={()=>go("balanceRedeem")}/><MoneyAction icon={History} label="资金及兑换记录" sub="查看每一笔账户资金变动" onClick={()=>go("records")}/></div>
          </>}

          {page === "deposit" && <><div className="hm-page-intro"><small>USDT DEPOSIT</small><h1>游戏充值</h1><p>向平台账户充值 USDT，到账后计入统一账户余额。</p></div><div className="hm-panel"><label className="hm-label">充值网络</label><div className="hm-face-grid"><button className="selected">TRC20</button><button>BEP20</button><button>ERC20</button></div><label className="hm-label">充值金额（USDT）</label><input className="hm-input" placeholder="输入充值金额"/><div className="hm-address"><small>充值地址 · 演示占位</small><b>真实地址将在安全环境加载</b><button onClick={()=>setShowNotice(true)}><Copy size={14}/>复制地址</button></div><div className="hm-region-alert"><ShieldCheck size={16}/>请核对网络与地址，链上转账不可撤销。</div><button className="hm-primary" onClick={()=>setShowNotice(true)}>查看充值记录</button></div><p className="hm-muted">当前为 UI 原型，不生成充值地址、不发起链上交易。</p></>}

          {page === "withdraw" && <><div className="hm-page-intro"><small>USDT WITHDRAWAL</small><h1>游戏提款</h1><p>提交后进入审核流程，处理状态可在提款记录中查询。</p></div><div className="hm-panel"><label className="hm-label">提款网络</label><div className="hm-face-grid"><button className="selected">TRC20</button><button>BEP20</button><button>ERC20</button></div><label className="hm-label">提款地址</label><input className="hm-input" placeholder="输入或选择已绑定地址"/><label className="hm-label">提款金额（USDT）</label><input className="hm-input" placeholder="输入金额"/><div className="hm-price-row"><span>可用余额</span><b>— USDT</b></div><button className="hm-primary" onClick={()=>setShowNotice(true)}>提交提款申请</button></div><div className="hm-risk"><ShieldCheck size={16}/>提款将按规则冻结相应金额，审核拒绝或失败时按账务流程解冻。</div></>}

          {page === "balanceRedeem" && <><div className="hm-page-intro"><small>BALANCE REDEMPTION</small><h1>余额兑换<br/><em>礼品卡</em></h1><p>使用 USDT 账户余额兑换可用商品。</p></div><div className="hm-redemption-switch"><button className="active" onClick={()=>setRedeemMode("balance")}>余额兑换</button><button onClick={()=>go("pointsRedeem")}>积分兑换</button></div><div className="hm-balance-strip"><span>可用余额</span><b>— USDT</b></div><div className="hm-product-list">{products.slice(0,4).map(p=><ProductTile key={p.id} p={p}/>)}</div><div className="hm-risk"><ShieldCheck size={16}/>仅显示已开放余额兑换入口的商品。提交后生成独立余额兑换记录。</div></>}

          {page === "pointsRedeem" && <><div className="hm-page-intro"><small>POINTS REDEMPTION</small><h1>积分兑换<br/><em>礼品卡</em></h1><p>使用平台积分兑换符合条件的礼品卡。</p></div><div className="hm-redemption-switch"><button onClick={()=>go("balanceRedeem")}>余额兑换</button><button className="active">积分兑换</button></div><div className="hm-balance-strip points"><span>可用积分</span><b>— PTS</b></div><div className="hm-product-list">{products.slice(1,5).map(p=><ProductTile key={p.id} p={p}/>)}</div><div className="hm-risk"><Star size={16}/>积分兑换独立扣减积分、独立记录，不与 USDT 余额兑换混用。</div></>}

          {page === "records" && <><div className="hm-page-intro"><small>ACCOUNT STATEMENTS</small><h1>资金及兑换记录</h1><p>每类业务独立记录，状态与账务明细可追溯。</p></div><div className="hm-record-cats">{["全部","充值","提款","余额兑换","积分兑换","游戏账务","奖励","佣金"].map(t=><button className={recordTab===t?"active":""} key={t} onClick={()=>setRecordTab(t)}>{t}</button>)}</div><div className="hm-empty-state"><History size={28}/><b>暂无{recordTab==="全部"?"资金及兑换":recordTab}记录</b><p>真实记录产生后，将展示时间、业务编号、金额、状态与账务关联。</p></div></>}
        </main>

        {bottom && <nav className="hm-bottom-nav">{(["home","shop","activity","share","me"] as Page[]).map((p,i)=>{const icons=[Home,ShoppingBag,Ticket,Share2,UserRound];const Icon=icons[i];return <button key={p} className={page===p?"active":""} onClick={()=>go(p)}><Icon size={19}/><span>{pageNames[p]}</span></button>;})}</nav>}
      </div>
      <div className="hm-preview-caption"><span><i/> 可交互页面原型</span><span>共 15 个页面 · 点击入口切换</span></div>
      {showNotice && <div className="hm-toast" role="status">这是交互原型，尚未连接真实资金或游戏服务。</div>}
    </div>
  );
}
