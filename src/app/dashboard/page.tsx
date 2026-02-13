'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import styles from './dashboard.module.css';
import { Users, MessageSquare, Calendar, CheckSquare, Settings, LogOut } from 'lucide-react';

export default function Dashboard() {
    const [user, setUser] = useState<any>(null);
    const [family, setFamily] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [inviteCode, setInviteCode] = useState('');
    const [familyName, setFamilyName] = useState('');
    const router = useRouter();

    useEffect(() => {
        checkUser();
    }, []);

    const checkUser = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            router.push('/auth');
            return;
        }
        setUser(user);
        fetchFamily(user.id);
    };

    const fetchFamily = async (userId: string) => {
        const { data, error } = await supabase
            .from('family_members')
            .select('family_id, families(*)')
            .eq('profile_id', userId)
            .single();

        if (data) {
            setFamily(data.families);
        }
        setLoading(false);
    };

    const createFamily = async () => {
        if (!familyName) return;
        setLoading(true);
        const code = Math.random().toString(36).substring(2, 8).toUpperCase();

        const { data: familyData, error: familyError } = await supabase
            .from('families')
            .insert({ name: familyName, invite_code: code, created_by: user.id })
            .select()
            .single();

        if (familyError) {
            console.error('Family creation error:', familyError);
            alert(`가족 생성 실패: ${familyError.message}`);
            setLoading(false);
            return;
        }

        if (familyData) {
            const { error: memberError } = await supabase.from('family_members').insert({
                family_id: familyData.id,
                profile_id: user.id,
                role: 'admin'
            });

            if (memberError) {
                console.error('Member joining error:', memberError);
                alert(`가족 멤버 추가 실패: ${memberError.message}`);
            } else {
                setFamily(familyData);
            }
        }
        setLoading(false);
    };

    const joinFamily = async () => {
        if (!inviteCode) return;
        setLoading(true);

        const { data: familyData, error: familyError } = await supabase
            .from('families')
            .select()
            .eq('invite_code', inviteCode.toUpperCase())
            .single();

        if (familyError) {
            console.error('Family fetch error:', familyError);
            alert('초대 코드를 찾을 수 없거나 오류가 발생했습니다.');
            setLoading(false);
            return;
        }

        if (familyData) {
            const { error: memberError } = await supabase.from('family_members').insert({
                family_id: familyData.id,
                profile_id: user.id,
                role: 'member'
            });

            if (memberError) {
                console.error('Member join error:', memberError);
                alert(`가족 가입 실패: ${memberError.message}`);
            } else {
                setFamily(familyData);
            }
        }
        setLoading(false);
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push('/auth');
    };

    if (loading) return <div className={styles.loading}>로드 중...</div>;

    if (!family) {
        return (
            <div className={styles.setupWrapper}>
                <div className="card">
                    <h1>가족 그룹 시작하기</h1>
                    <div className={styles.setupType}>
                        <div className={styles.setupBox}>
                            <h3>가족 그룹 만들기</h3>
                            <input
                                type="text"
                                placeholder="가족 이름 (예: 우리집)"
                                value={familyName}
                                onChange={(e) => setFamilyName(e.target.value)}
                            />
                            <button className="btn btn-primary" onClick={createFamily}>생성하기</button>
                        </div>
                        <div className={styles.divider}>또는</div>
                        <div className={styles.setupBox}>
                            <h3>초대 코드로 참여하기</h3>
                            <input
                                type="text"
                                placeholder="6자리 코드 입력"
                                value={inviteCode}
                                onChange={(e) => setInviteCode(e.target.value)}
                            />
                            <button className="btn btn-primary" onClick={joinFamily}>가입하기</button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.dashboardLayout}>
            <aside className={styles.sidebar}>
                <div className={styles.logo}>👪 Family App</div>
                <nav className={styles.nav}>
                    <button className={styles.navItem} onClick={() => router.push('/dashboard')}><Users size={20} /> 멤버</button>
                    <button className={styles.navItem} onClick={() => router.push('/chat')}><MessageSquare size={20} /> 채팅</button>
                    <button className={styles.navItem} onClick={() => router.push('/calendar')}><Calendar size={20} /> 일정</button>
                    <button className={styles.navItem} onClick={() => router.push('/todo')}><CheckSquare size={20} /> 할 일</button>
                </nav>
                <div className={styles.sidebarFooter}>
                    <button className={styles.logoutBtn} onClick={handleLogout}><LogOut size={18} /> 로그아웃</button>
                </div>
            </aside>

            <main className={styles.mainContent}>
                <header className={styles.header}>
                    <h2>{family.name}의 대시보드</h2>
                    <div className={styles.inviteInfo}>
                        초대 코드: <code>{family.invite_code}</code>
                    </div>
                </header>

                <section className={styles.grid}>
                    <div className="card" onClick={() => router.push('/chat')}>
                        <h3>최근 채팅</h3>
                        <p>메시지를 확인하세요.</p>
                    </div>
                    <div className="card" onClick={() => router.push('/calendar')}>
                        <h3>오늘의 일정</h3>
                        <p>예정된 가족 일정이 없습니다.</p>
                    </div>
                    <div className="card" onClick={() => router.push('/todo')}>
                        <h3>할 일 목록</h3>
                        <p>남은 할 일을 확인하세요.</p>
                    </div>
                </section>
            </main>
        </div>
    );
}
