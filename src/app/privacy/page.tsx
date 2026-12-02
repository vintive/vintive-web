import LegalLayout, { SERVICE_NAME, OPERATOR } from "@/components/legal/LegalLayout";

export const metadata = { title: "개인정보처리방침 | Vintive" };

export default function PrivacyPage() {
  return (
    <LegalLayout title="개인정보처리방침">
      <p>
        {SERVICE_NAME}(이하 &quot;서비스&quot;)는 인스타그램 라이브 방송으로 상품을 파는
        셀러가 주문 확인과 결제 안내, 주문 관리를 할 수 있도록 돕는 서비스입니다.
        운영자 {OPERATOR}는 서비스 제공에 필요한 최소한의 정보만 수집하고, 아래 방침에
        따라 처리합니다.
      </p>

      <section className="space-y-2">
        <h2 className="text-lg font-black text-slate-900">1. 수집하는 정보</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>셀러(회원):</strong> 이메일, 상호명, 입금 계좌 정보(은행명·계좌번호·예금주),
            등록한 상품 정보, 인스타그램 계정 ID와 사용자 이름, 인스타그램 연동 시
            발급되는 액세스 토큰
          </li>
          <li>
            <strong>구매자:</strong> 셀러의 라이브 방송에 남긴 댓글(인스타그램 사용자 이름,
            댓글 내용), 결제 페이지에서 직접 입력하는 이름·연락처·배송지
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-black text-slate-900">2. 이용 목적</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>라이브 방송 댓글에서 주문(예: &quot;4번&quot;)을 확인하고 낙찰자를 정하기</li>
          <li>낙찰된 구매자에게 결제 링크를 인스타그램 DM(비공개 답장)으로 보내기</li>
          <li>주문·입금·발송 관리와 셀러에게 필요한 정보 제공</li>
          <li>서비스 보안과 오류 대응</li>
        </ul>
        <p>
          인스타그램에서 받은 정보는 위 목적에만 사용하며, 판매하거나 광고에 쓰거나 인공지능
          학습에 사용하지 않습니다.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-black text-slate-900">3. 인스타그램(Meta) 권한</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            서비스는 셀러가 연동에 동의한 인스타그램 프로페셔널 계정의 기본 정보와 댓글,
            메시지 권한만 사용합니다.
          </li>
          <li>
            읽는 정보는 해당 계정의 <strong>라이브 방송 댓글</strong>이고, 보내는 메시지는
            낙찰된 구매자에게 가는 <strong>결제 안내 DM</strong>입니다.
          </li>
          <li>
            셀러는 언제든 관리자 화면의 「연동 해제」 또는 인스타그램 설정의 「앱 및
            웹사이트」에서 권한을 철회할 수 있습니다.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-black text-slate-900">4. 보유 기간</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>인스타그램 연동 정보(토큰 등): 연동 해제 시 서비스에서 삭제합니다.</li>
          <li>회원 정보와 상품·주문 정보: 이용 기간 동안 보관하며, 삭제를 요청하면 지체 없이 삭제합니다.</li>
          <li>관계 법령에서 보관을 요구하는 정보는 해당 기간 동안 보관한 뒤 삭제합니다.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-black text-slate-900">5. 처리를 맡기는 업체</h2>
        <p>서비스 제공을 위해 아래 업체의 인프라를 이용하며, 정보는 서비스 제공 목적으로만 처리됩니다.</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Supabase (데이터베이스, 로그인)</li>
          <li>Vercel (웹 서비스 호스팅)</li>
          <li>Amazon Web Services (라이브 댓글 조회 서버)</li>
          <li>Meta Platforms (인스타그램 연동 API)</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-black text-slate-900">6. 안전성 확보 조치</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            인스타그램 액세스 토큰은 <strong>암호화하여 저장</strong>합니다(AES-256-GCM).
          </li>
          <li>
            데이터베이스는 계정별 접근 제어(행 수준 보안)를 적용해, 로그인한 셀러는 본인의
            데이터만 조회·수정할 수 있습니다.
          </li>
          <li>
            결제 페이지는 필요한 정보(상품, 입금 계좌)만 서버를 통해 조회하며, 구매자가 입력한
            배송 정보는 서버를 통해서만 저장됩니다.
          </li>
          <li>모든 통신은 암호화된 연결(HTTPS)로 이루어집니다.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-black text-slate-900">7. 이용자의 권리</h2>
        <p>
          본인 정보의 열람·정정·삭제를 요청할 수 있습니다. 삭제 방법은{" "}
          <a className="text-blue-600 underline" href="/data-deletion">
            데이터 삭제 안내
          </a>
          를 참고하세요.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-black text-slate-900">8. 방침의 변경</h2>
        <p>내용이 바뀌면 이 페이지에 시행일과 함께 공지합니다.</p>
      </section>
    </LegalLayout>
  );
}
