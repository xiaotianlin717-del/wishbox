import Image from "next/image";
import Link from "next/link";
import WishBoxDemo from "@/components/wishbox-demo";
import { getSessionUser } from "@/lib/server/session";

const steps = [
  { number: "01", title: "一起装进愿望", text: "把想去的地方、想吃的东西，和那些还没来得及说的以后，轻轻放进盒子。" },
  { number: "02", title: "交给一点惊喜", text: "准备好时，随机抽取一张。今天要做什么，就让期待替你们回答。" },
  { number: "03", title: "把今天过成回忆", text: "完成后留下照片和一句话，让普通的一天，也有了值得珍藏的样子。" },
];

const faqs = [
  { question: "WishBox 是什么？", answer: "WishBox 是一个把两个人或一群人的共同愿望收集起来、再一起实现的温柔小盒子：创建愿望盒、邀请成员、放入愿望、等概率随机抽取、完成后双方确认，并自动生成可收藏和分享的纪念卡片。" },
  { question: "演示体验会保存我的数据吗？", answer: "首页下方的本地演示只保存在当前浏览器的 localStorage 中；注册账号后的愿望盒与愿望数据则保存在运行此应用的服务器本地数据文件里，不会发送给第三方。请勿输入真实密码、证件号或敏感隐私内容。" },
  { question: "抽到的愿望一定要完成吗？", answer: "当然不用。抽取只是一个自愿的灵感；任何人都可以跳过、稍后再做，或者直接选择另一件事。" },
  { question: "现在可以邀请另一位成员吗？", answer: "可以。创建愿望盒后，所有者或管理员可以生成带有效期和使用次数上限的邀请链接与二维码，对方登录后即可加入。当前为本地单实例运行的原型，尚未部署到公网。" },
  { question: "惊喜模式是怎么保护惊喜的？", answer: "在惊喜模式下，愿望在抽取前不会向其他成员展示标题、描述、分类、封面和创建者，搜索、统计、时间轴和通知也不会泄露内容；抽取成功后才会自动揭晓。" },
  { question: "支付是真的吗？", answer: "不是。主题商店使用受控的模拟支付，不会产生真实扣款；生产环境默认关闭模拟支付，需要接入合规支付渠道后才能使用。" },
];

export default async function Home() {
  const user = await getSessionUser();
  const primaryHref = user ? "/dashboard" : "/register";
  const primaryLabel = user ? "进入控制台" : "开始使用 WishBox";
  const secondaryHref = user ? "/boxes/new" : "/login";
  const secondaryLabel = user ? "创建新的愿望盒" : "已有账号？直接登录";

  return (
    <>
      <header className="site-header">
        <Link className="brand" href="/" aria-label="WishBox 首页">
          <Image src="/brand/wishbox-mark.svg" width={42} height={42} alt="" priority />
          <span>WishBox<span className="brand-dot">.</span></span>
        </Link>
        <nav className="main-nav" aria-label="主导航">
          <a href="#how-it-works">如何使用</a>
          <a href="#moments">一起创造</a>
          <a href="#demo">体验演示</a>
        </nav>
        <Link className="header-cta" href={primaryHref}>{primaryLabel} <span aria-hidden="true">↗</span></Link>
      </header>

      <main>
        <section className="hero section-shell">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-sparkle">✳</span> 给共同生活的一封小情书</p>
            <h1>把我们的以后，<br />装进一个<span className="hand-underline">小盒子</span>。</h1>
            <p className="hero-description">把想一起做的事情放进愿望盒。让每一次抽取都成为新的期待，让每一次完成都成为值得收藏的回忆。</p>
            <div className="hero-actions">
              <Link className="button button-primary" href={primaryHref}>{primaryLabel} <span aria-hidden="true">↗</span></Link>
              <Link className="text-link" href={secondaryHref}>{secondaryLabel} <span aria-hidden="true">→</span></Link>
            </div>
            <div className="hero-note"><span className="avatar-stack" aria-hidden="true"><i>♡</i><i>✿</i><i>☼</i></span><span>给想把平凡日子过得特别的你们</span></div>
          </div>
          <div className="hero-art" aria-label="一只装着愿望卡片的原创插画盒子">
            <span className="art-spark art-spark-one" aria-hidden="true">✳</span>
            <span className="art-spark art-spark-two" aria-hidden="true">✦</span>
            <span className="art-note art-note-top">some day, together</span>
            <div className="floating-card floating-card-back"><span>去看一次日出</span><i>☼</i></div>
            <div className="floating-card floating-card-front"><i>♡</i><span>把喜欢的歌<br />分享给你</span></div>
            <Image className="hero-box-image" src="/brand/wishbox-hero.svg" width={520} height={430} alt="奶油色礼物盒里装着写有愿望的信笺" />
            <span className="art-note art-note-bottom">a little box of us</span>
            <span className="art-heart" aria-hidden="true">♡</span>
          </div>
          <a href="#how-it-works" className="scroll-cue"><span /> 往下，收藏一些以后</a>
        </section>

        <section className="intro-strip" id="moments">
          <div className="intro-inner">
            <p>有些快乐，不必等到特别的日子。</p>
            <span className="intro-divider" aria-hidden="true">✳</span>
            <p>只要是和你一起，就值得记下来。</p>
          </div>
        </section>

        <section className="section-shell how-section" id="how-it-works">
          <div className="section-heading">
            <p className="eyebrow">A LITTLE RITUAL</p>
            <h2>让期待，有一个<span>小小的仪式</span></h2>
            <p>不需要计划得很满，只需要留一点位置给惊喜。</p>
          </div>
          <div className="steps-grid">
            {steps.map((step) => (
              <article className="step-card" key={step.number}>
                <span className="step-number">{step.number}</span>
                <span className={`step-illustration step-illustration-${step.number}`} aria-hidden="true">
                  {step.number === "01" ? "✉" : step.number === "02" ? "✳" : "♡"}
                </span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="demo-section" id="demo">
          <div className="section-shell">
            <div className="section-heading demo-heading">
              <p className="eyebrow">YOUR LITTLE PREVIEW</p>
              <h2>先从一个<span>小小的愿望</span>开始</h2>
              <p>这是一个独立的本地体验。加一张愿望，看看盒子里会发生什么。</p>
            </div>
            <WishBoxDemo />
            <p className="demo-privacy"><span aria-hidden="true">♧</span> 下方演示数据仅保存在这台设备的浏览器中，不会上传或分享。</p>
            <p className="demo-privacy" style={{ marginTop: 6 }}>
              <Link href={primaryHref} style={{ color: "var(--rose-deep)", fontWeight: 600 }}>想要真正的多人愿望盒？{user ? "进入控制台 →" : "注册并创建愿望盒 →"}</Link>
            </p>
          </div>
        </section>

        <section className="section-shell themes-section">
          <div className="theme-copy">
            <p className="eyebrow">LITTLE THINGS, BIG MEMORIES</p>
            <h2>回忆不必盛大，<br />但值得<span>好好收藏</span>。</h2>
            <p>一张照片，一句只有你们懂的话。等到某个平常的日子再翻开，原来已经一起走了这么远。</p>
            <Link className="text-link" href={user ? "/dashboard" : "/register"}>去收藏你们的纪念卡片 <span aria-hidden="true">↗</span></Link>
          </div>
          <div className="memory-stack" aria-label="纪念卡片示例">
            <article className="memory-card memory-card-back"><span>OUR LITTLE DAYS</span><i>✿</i></article>
            <article className="memory-card memory-card-main">
              <span className="memory-date">APRIL  ·  06</span>
              <div className="memory-sun" aria-hidden="true"><span>☼</span></div>
              <p>一起去看<br />春天的海。</p>
              <span className="memory-caption">the day we kept for ourselves</span>
              <span className="memory-stamp" aria-hidden="true">♡</span>
            </article>
            <span className="memory-caption-float">a day to remember</span>
          </div>
        </section>

        <section className="closing-section">
          <div className="closing-inner">
            <span className="closing-flower" aria-hidden="true">✿</span>
            <p className="eyebrow">THE FUTURE LOOKS LOVELY</p>
            <h2>留一点期待，<br />给下一次的<span>我们</span>。</h2>
            <Link className="button button-light" href={primaryHref}>{primaryLabel} <span aria-hidden="true">↗</span></Link>
          </div>
          <span className="closing-doodle closing-doodle-left" aria-hidden="true">♡</span>
          <span className="closing-doodle closing-doodle-right" aria-hidden="true">✳</span>
        </section>

        <section className="section-shell faq-section">
          <div className="faq-intro">
            <p className="eyebrow">A FEW THINGS TO KNOW</p>
            <h2>你可能还想知道</h2>
            <p>把规则说清楚，才能放心地把心意放进来。</p>
          </div>
          <div className="faq-list">
            {faqs.map((faq) => (
              <details key={faq.question}>
                <summary>{faq.question}<span aria-hidden="true">＋</span></summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-main">
          <Link className="brand footer-brand" href="/">
            <Image src="/brand/wishbox-mark.svg" width={38} height={38} alt="" />
            <span>WishBox<span className="brand-dot">.</span></span>
          </Link>
          <p>把我们的以后，装进一个小盒子。</p>
          <span className="footer-made">用一点点喜欢，慢慢做成。 <span aria-hidden="true">♡</span></span>
        </div>
        <div className="footer-bottom">
          <span>© 2026 WishBox · 本地全栈原型</span>
          <div>
            <Link href="/privacy">隐私说明</Link>
            <Link href="/terms">使用须知</Link>
            <Link href="/feedback">意见反馈</Link>
            <a href="#demo">体验演示</a>
          </div>
        </div>
      </footer>
    </>
  );
}
