import LegalLayout, { ContactLine } from "@/components/legal/LegalLayout";

export const metadata = { title: "데이터 삭제 안내 | Vintive" };

export default function DataDeletionPage() {
  return (
    <LegalLayout title="데이터 삭제 안내">
      <p>
        서비스에 저장된 본인의 정보를 삭제하는 방법입니다. 아래 방법 중 편한 것을 선택하세요.
      </p>

      <section className="space-y-2">
        <h2 className="text-lg font-black text-slate-900">1. 인스타그램 연동만 끊기 (셀러)</h2>
        <ol className="list-decimal pl-5 space-y-1">
          <li>관리자 화면에 로그인해 <strong>가게 설정</strong>으로 이동합니다.</li>
          <li><strong>인스타그램 연동</strong> 영역에서 <strong>연동 해제</strong>를 누릅니다.</li>
          <li>서비스에 저장된 인스타그램 액세스 토큰과 계정 연결 정보가 삭제되고, 라이브 댓글 자동 처리가 중단됩니다.</li>
          <li>
            인스타그램 쪽 권한도 철회하려면 인스타그램의 <strong>설정 → 앱 및 웹사이트</strong>에서
            이 앱을 제거하세요.
          </li>
        </ol>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-black text-slate-900">2. 계정과 모든 데이터 삭제 요청</h2>
        <p>
          회원 정보, 상품, 주문 정보를 포함한 모든 데이터의 삭제를 원하면 아래 문의처로
          삭제를 요청해 주세요. 가입한 이메일 주소와 인스타그램 사용자 이름을 알려주시면
          본인 확인 후 처리하며, 관계 법령에서 보관을 요구하는 정보를 제외하고 지체 없이
          삭제합니다.
        </p>
        <p>
          문의: <ContactLine />
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-black text-slate-900">3. 구매자의 경우</h2>
        <p>
          결제 페이지에서 입력한 이름·연락처·배송지의 삭제를 원하는 구매자는 위 문의처로
          주문한 상품과 시각을 알려주세요. 해당 셀러와 함께 확인한 뒤 처리합니다.
        </p>
      </section>
    </LegalLayout>
  );
}
