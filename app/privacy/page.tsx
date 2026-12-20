import Link from "next/link";

export const metadata = { title: "隐私说明｜WishBox" };

export default function PrivacyPage() {
  return (
    <main className="policy-shell">
      <Link className="policy-back" href="/">← 返回 WishBox</Link>
      <p className="eyebrow">YOUR PRIVACY MATTERS</p>
      <h1>隐私说明</h1>
      <p className="policy-lead">这份说明对应当前可运行的本地全栈原型（v1.0 预览版），不是正式运营的法律文件。</p>

      <h2>我们处理哪些数据？</h2>
      <p>注册与使用过程中，应用会处理你在本应用中主动提供的信息：邮箱、昵称、经 scrypt 加盐哈希后的密码、你创建或加入的愿望盒、愿望内容与隐私模式、邀请记录、完成记录与照片、留言、通知、偏好设置、订单与权益记录，以及用于安全审计的必要操作日志。请求限流会临时使用 IP 地址，保存在进程内存中。</p>

      <h2>数据存储在哪里？</h2>
      <p>当前原型把数据保存在运行本应用的服务器本地数据文件（默认 .data/db.json）中，不发送给任何第三方分析、广告或云服务。照片会以 Data URL 形式写入该本地文件，请勿上传真实敏感照片。首页下方的独立游客演示仍只保存在你当前浏览器的 localStorage 中。</p>

      <h2>登录与安全</h2>
      <p>登录状态通过 HttpOnly、SameSite=Lax 的会话 Cookie 维护；密码使用 scrypt 哈希，会话令牌与邀请/分享令牌仅以 SHA-256 摘要形式存储。所有愿望盒数据访问、成员角色、抽取、完成确认与惊喜模式隐藏均在服务端校验，不依赖前端隐藏。接口配置了基础限流与安全响应头。</p>

      <h2>你的权利</h2>
      <p>你可以在「设置」中修改资料、密码与通知偏好，导出包含个人数据的 JSON 文件，或提交删除账号申请。当前原型中删除申请会被记录并等待人工核验处理；正式上线前需要接入异步删除、备份恢复与可审计的生命周期流程。</p>

      <h2>Cookie 使用</h2>
      <p>本应用仅使用一个必要的会话 Cookie 维持登录状态，未接入第三方统计、广告或追踪 Cookie。</p>

      <h2>当前不包含的能力</h2>
      <p>真实邮件发送与邮箱验证投递、真实支付渠道、云端对象存储、跨设备实时推送、生产级备份与监控尚未接入。模拟支付不会产生真实扣款。正式上线前必须根据实际运营主体、服务地区与第三方服务商重新制定并审查隐私政策。</p>

      <p className="policy-footnote">最后更新：2026 年 12 月 · WishBox 本地全栈原型</p>
    </main>
  );
}
