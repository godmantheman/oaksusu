import './globals.css'
import type { Metadata } from 'next'

export const metadata: Metadata = {
    title: 'Family App - 우리 가족만의 공간',
    description: '가족 그룹, 채팅, 일정, 할 일을 한곳에서 관리하세요.',
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="ko">
            <body>{children}</body>
        </html>
    )
}
