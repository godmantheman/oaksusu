import { redirect } from 'next/navigation';

export default function Home() {
    // 간단하게 루트 접속 시 로그인 페이지로 이동하거나 대시보드로 이동
    // 실제 앱에서는 세션 체크를 하겠지만 초기 단계이므로 리다이렉트
    redirect('/auth');
}
