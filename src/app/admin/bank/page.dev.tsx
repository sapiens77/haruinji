// 개발 서버 전용 문제 편집 화면. 파일 이름이 page.dev.tsx라서 운영 빌드에는 라우트가 없다(next.config.ts).
import { BankEditor } from "@/components/admin/BankEditor";

export default function AdminBankPage() {
  return <BankEditor />;
}
