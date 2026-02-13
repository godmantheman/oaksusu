'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import styles from './calendar.module.css';
import { ArrowLeft, Plus, Clock, MapPin } from 'lucide-react';

export default function CalendarPage() {
    const [schedules, setSchedules] = useState<any[]>([]);
    const [title, setTitle] = useState('');
    const [startAt, setStartAt] = useState('');
    const [user, setUser] = useState<any>(null);
    const [family, setFamily] = useState<any>(null);
    const router = useRouter();

    useEffect(() => {
        initCalendar();
    }, []);

    const initCalendar = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            router.push('/auth');
            return;
        }
        setUser(user);

        const { data: familyMember } = await supabase
            .from('family_members')
            .select('family_id, families(*)')
            .eq('profile_id', user.id)
            .single();

        if (!familyMember) {
            router.push('/dashboard');
            return;
        }
        setFamily(familyMember.families);
        fetchSchedules(familyMember.family_id);
    };

    const fetchSchedules = async (familyId: string) => {
        const { data } = await supabase
            .from('schedules')
            .select('*')
            .eq('family_id', familyId)
            .order('start_at', { ascending: true });
        if (data) setSchedules(data);
    };

    const addSchedule = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim() || !startAt || !user || !family) return;

        const { error } = await supabase.from('schedules').insert({
            family_id: family.id,
            title: title.trim(),
            start_at: new Date(startAt).toISOString(),
            created_by: user.id
        });

        if (error) alert(error.message);
        setTitle('');
        setStartAt('');
        fetchSchedules(family.id);
    };

    if (!family) return <div>로드 중...</div>;

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <button className={styles.backBtn} onClick={() => router.push('/dashboard')}>
                    <ArrowLeft size={20} />
                </button>
                <h2>가족 일정</h2>
            </header>

            <div className="card" style={{ marginBottom: '2rem' }}>
                <h3>새 일정 추가</h3>
                <form className={styles.form} onSubmit={addSchedule}>
                    <input
                        type="text"
                        placeholder="일정 제목"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        required
                    />
                    <input
                        type="datetime-local"
                        value={startAt}
                        onChange={(e) => setStartAt(e.target.value)}
                        required
                    />
                    <button type="submit" className="btn btn-primary"><Plus size={18} /> 추가</button>
                </form>
            </div>

            <div className={styles.scheduleList}>
                {schedules.map((item) => (
                    <div key={item.id} className={styles.scheduleItem}>
                        <div className={styles.dateInfo}>
                            <span className={styles.month}>{new Date(item.start_at).getMonth() + 1}월</span>
                            <span className={styles.day}>{new Date(item.start_at).getDate()}일</span>
                        </div>
                        <div className={styles.content}>
                            <h4>{item.title}</h4>
                            <div className={styles.meta}>
                                <Clock size={14} />
                                {new Date(item.start_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                        </div>
                    </div>
                ))}
                {schedules.length === 0 && <p className={styles.empty}>등록된 일정이 없습니다.</p>}
            </div>
        </div>
    );
}
