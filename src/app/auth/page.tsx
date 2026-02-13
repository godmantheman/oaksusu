'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import styles from './auth.module.css';

export default function AuthPage() {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [loading, setLoading] = useState(false);

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            if (isLogin) {
                const { error } = await supabase.auth.signInWithPassword({ email, password });
                if (error) throw error;
                window.location.href = '/dashboard';
            } else {
                const { data, error } = await supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        data: { display_name: name }
                    }
                });
                if (error) throw error;

                // 프로필 테이블에도 추가 (SQL에서 트리거로 처리할 수도 있지만 여기서도 시도)
                if (data.user) {
                    await supabase.from('profiles').insert({
                        id: data.user.id,
                        name: name
                    });
                }
                alert('회원가입 완료! 이메일을 확인해 주세요.');
            }
        } catch (err: any) {
            alert(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={styles.wrapper}>
            <div className={`${styles.card} card`}>
                <h1>{isLogin ? '로그인' : '회원가입'}</h1>
                <form onSubmit={handleAuth} className={styles.form}>
                    {!isLogin && (
                        <div className={styles.inputGroup}>
                            <label>이름</label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </div>
                    )}
                    <div className={styles.inputGroup}>
                        <label>이메일</label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>
                    <div className={styles.inputGroup}>
                        <label>비밀번호</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={loading}>
                        {loading ? '처리 중...' : (isLogin ? '로그인' : '회원가입')}
                    </button>
                </form>
                <p onClick={() => setIsLogin(!isLogin)} className={styles.toggle}>
                    {isLogin ? '아직 계정이 없으신가요? 회원가입' : '이미 계정이 있으신가요? 로그인'}
                </p>
            </div>
        </div>
    );
}
