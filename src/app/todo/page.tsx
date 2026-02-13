'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import styles from './todo.module.css';
import { ArrowLeft, Trash2, Plus, CheckCircle, Circle } from 'lucide-react';

export default function TodoPage() {
    const [todos, setTodos] = useState<any[]>([]);
    const [newTodo, setNewTodo] = useState('');
    const [user, setUser] = useState<any>(null);
    const [family, setFamily] = useState<any>(null);
    const router = useRouter();

    useEffect(() => {
        initTodos();
    }, []);

    const initTodos = async () => {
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
        fetchTodos(familyMember.family_id);
    };

    const fetchTodos = async (familyId: string) => {
        const { data } = await supabase
            .from('todos')
            .select('*')
            .eq('family_id', familyId)
            .order('created_at', { ascending: false });
        if (data) setTodos(data);
    };

    const addTodo = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTodo.trim() || !user || !family) return;

        const { error } = await supabase.from('todos').insert({
            family_id: family.id,
            title: newTodo.trim(),
            created_by: user.id
        });

        if (error) alert(error.message);
        setNewTodo('');
        fetchTodos(family.id);
    };

    const toggleTodo = async (id: string, isCompleted: boolean) => {
        await supabase.from('todos').update({ is_completed: !isCompleted }).eq('id', id);
        fetchTodos(family.id);
    };

    const deleteTodo = async (id: string) => {
        await supabase.from('todos').delete().eq('id', id);
        fetchTodos(family.id);
    };

    if (!family) return <div>로드 중...</div>;

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <button className={styles.backBtn} onClick={() => router.push('/dashboard')}>
                    <ArrowLeft size={20} />
                </button>
                <h2>할 일 목록</h2>
            </header>

            <form className={styles.inputArea} onSubmit={addTodo}>
                <input
                    type="text"
                    placeholder="새로운 할 일을 입력하세요..."
                    value={newTodo}
                    onChange={(e) => setNewTodo(e.target.value)}
                />
                <button type="submit" className="btn btn-primary"><Plus size={20} /></button>
            </form>

            <div className={styles.list}>
                {todos.map((todo) => (
                    <div key={todo.id} className={`${styles.item} ${todo.is_completed ? styles.completed : ''}`}>
                        <button className={styles.checkBtn} onClick={() => toggleTodo(todo.id, todo.is_completed)}>
                            {todo.is_completed ? <CheckCircle className={styles.checked} /> : <Circle />}
                        </button>
                        <span className={styles.title}>{todo.title}</span>
                        <button className={styles.deleteBtn} onClick={() => deleteTodo(todo.id)}>
                            <Trash2 size={18} />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}
