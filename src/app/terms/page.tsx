import LegalLayout, { SERVICE_NAME, OPERATOR } from "@/components/legal/LegalLayout";

export const metadata = { title: "이용약관 | Vintive" };

export default function TermsPage() {
  return (
    <LegalLayout title="이용약관">
      <section className="space-y-2">
        <h2 className="text-lg font-black text-slate-900">1. 서비스</h2>
        <p>
          {SERVICE_NAME}는 {OPERATOR}가 운영하는 서비스로, 인스타그램 라이브 방송 셀러가
          댓글 주문 확인, 결제 안내 DM 발송, 주문 관리를 할 수 있도록 돕습니다. 현재는
          초대받은 셀러를 대상으로 한 시험(베타) 운영 단계입니다.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-black text-slate-900">2. 이용 조건</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>인스타그램 프로페셔널(비즈니스/크리에이터) 계정이 필요합니다.</li>
          <li>셀러는 인스타그램과 Meta의 이용 정책, 관련 법령을 지켜야 합니다.</li>
          <li>셀러는 구매자에게서 받은 정보를 주문 처리 목적으로만 사용해야 합니다.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-black text-slate-900">3. 금지 행위</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>다른 사람의 계정이나 정보를 도용하는 행위</li>
          <li>서비스를 이용해 스팸이나 원치 않는 메시지를 보내는 행위</li>
          <li>서비스의 정상 운영을 방해하거나 보안을 우회하려는 행위</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-black text-slate-900">4. 서비스의 변경과 중단</h2>
        <p>
          인스타그램·Meta의 정책이나 API가 바뀌면 일부 기능이 제한되거나 중단될 수
          있으며, 운영자는 서비스 내용을 바꾸거나 중단할 수 있습니다. 이 경우 가능한 한
          미리 알립니다.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-black text-slate-900">5. 책임의 범위</h2>
        <p>
          서비스는 셀러와 구매자 사이의 거래를 대신하지 않으며, 거래의 이행과 상품에 대한
          책임은 셀러에게 있습니다. 운영자는 천재지변, 외부 서비스(인스타그램, 호스팅 업체
          등)의 장애처럼 통제할 수 없는 사유로 생긴 손해에 책임을 지지 않습니다.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-black text-slate-900">6. 개인정보와 탈퇴</h2>
        <p>
          개인정보는{" "}
          <a className="text-blue-600 underline" href="/privacy">
            개인정보처리방침
          </a>
          에 따라 처리하며, 이용 종료와 데이터 삭제는{" "}
          <a className="text-blue-600 underline" href="/data-deletion">
            데이터 삭제 안내
          </a>
          를 따릅니다.
        </p>
      </section>
    </LegalLayout>
  );
}
