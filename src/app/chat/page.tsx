'use client';

import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import styles from './chat.module.css';
import { Send, ArrowLeft } from 'lucide-react';

export default function ChatPage() {
    const [messages, setMessages] = useState<any[]>([]);
    const [content, setContent] = useState('');
    const [user, setUser] = useState<any>(null);
    const [family, setFamily] = useState<any>(null);
    const router = useRouter();
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        initChat();
    }, []);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    const initChat = async () => {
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

        // Fetch existing messages
        const { data: msgs } = await supabase
            .from('messages')
            .select('*, profiles(name)')
            .eq('family_id', familyMember.family_id)
            .order('created_at', { ascending: true });

        if (msgs) setMessages(msgs);

        // Subscribe to new messages
        const channel = supabase
            .channel(`family_chat_${familyMember.family_id}`)
            .on('postgres_changes', {
                event: 'INSERT',
                schema: 'public',
                table: 'messages',
                filter: `family_id=eq.${familyMember.family_id}`
            }, async (payload) => {
                const { data: newMsg } = await supabase
                    .from('messages')
                    .select('*, profiles(name)')
                    .eq('id', payload.new.id)
                    .single();

                if (newMsg) {
                    setMessages((prev) => [...prev, newMsg]);
                }
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    };

    const sendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!content.trim() || !user || !family) return;

        const { error } = await supabase.from('messages').insert({
            family_id: family.id,
            sender_id: user.id,
            content: content.trim()
        });

        if (error) alert(error.message);
        setContent('');
    };

    if (!family) return <div>로드 중...</div>;

    return (
        <div className={styles.chatWrapper}>
            <header className={styles.header}>
                <button className={styles.backBtn} onClick={() => router.push('/dashboard')}>
                    <ArrowLeft size={20} />
                </button>
                <h2>{family.name} 채팅방</h2>
            </header>

            <div className={styles.messageList} ref={scrollRef}>
                {messages.map((msg) => (
                    <div
                        key={msg.id}
                        className={`${styles.messageItem} ${msg.sender_id === user.id ? styles.ownMessage : ''}`}
                    >
                        <div className={styles.senderName}>{msg.profiles?.name || '알 수 없음'}</div>
                        <div className={styles.messageBubble}>
                            {msg.content}
                            <span className={styles.time}>
                                {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                        </div>
                    </div>
                ))}
            </div>

            <form className={styles.inputArea} onSubmit={sendMessage}>
                <input
                    type="text"
                    placeholder="메시지를 입력하세요..."
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                />
                <button type="submit" className={styles.sendBtn}><Send size={20} /></button>
            </form>
        </div>
    );
}
