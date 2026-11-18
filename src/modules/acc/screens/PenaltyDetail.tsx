import {Button, Card, PageTitle} from 'components'
import {BUTTON_THEME} from 'constants/fields'
import {useAppContext, useData, useSearchParams} from 'hooks'
import interceptor from 'libraries/interceptor'
import {useQueryClient} from '@tanstack/react-query'
import {ReactNode} from 'react'
import {useNavigate, useParams} from 'react-router-dom'
import {showMessage} from 'utilities/alert'
import ReasonModal from '../components/ReasonModal'
import {API, cur, date, isLeader, money, Note, Page, refreshKeys} from '../helpers'

type Row = Record<string, any>
const STEPS = [['created', 'Aniqlangan'], ['calculated', 'Hisoblangan'], ['pending', 'Tasdiqlash kutilmoqda'], ['approved', 'Tasdiqlangan'],
	['applied', 'Qo‘llangan'], ['collected', 'Undirilgan']]
const ORDER: Record<string, number> = {calculated: 1, disputed: 1, pending: 2, approved: 3, applied: 4, partially_collected: 4, collected: 5, rejected: 2}
const EFFECT: Record<string, [string, string, string]> = {
	customer: ['Debitorlik (mijoz)', '+', 'Mijoz qarziga qo‘shiladi'],
	supplier: ['Kreditorlik (ta’minotchi)', '−', 'Keyingi to‘lovdan ushlash'],
	worker: ['Maosh', '−', 'Maoshdan ushlanadi'],
	seller: ['Maosh / bonus', '−', 'Maoshdan ushlanadi'],
	logistics: ['Haydovchi / tashuvchi', '−', 'Maoshdan yoki to‘lovdan ushlanadi']
}
const RULES = [['Mijozlar', 'Sotuv menejeri'], ['Ishchilar', 'Sex boshlig‘i / HR'], ['Sotuvchilar', 'Sotuv bo‘limi rahbari'],
	['Logistika', 'Logistika menejeri'], ['Ta’minotchilar', 'Omborchi / Xarid bo‘limi']]

const Stepper = ({status}: {status: string}) => {
	const at = ORDER[status] ?? 1
	const bad = status === 'rejected' || status === 'disputed'
	return (
		<div className="flex align-center" style={{gap: '.5rem'}}>
			{STEPS.map(([k, label], i) => (
				<div key={k} className="flex align-center" style={{gap: '.5rem', flex: i < STEPS.length - 1 ? 1 : undefined}}>
					<span style={{width: '1.6rem', height: '1.6rem', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
						fontSize: '.8rem', color: '#fff', background: i < at ? '#16a34a' : i === at ? (bad ? '#c2410c' : '#2563eb') : '#cbd5e1'}}>{i < at ? '✓' : i + 1}</span>
					<span style={{fontSize: '.85rem', color: i <= at ? '#1e293b' : '#94a3b8', whiteSpace: 'nowrap'}}>
						{i === at && bad ? (status === 'rejected' ? 'Rad etilgan' : 'Nizoli') : label}</span>
					{i < STEPS.length - 1 && <div style={{flex: 1, height: 2, background: i < at ? '#16a34a' : '#e2e8f0'}}/>}
				</div>
			))}
		</div>
	)
}

const Line = ({label, children, strong}: {label: string, children: ReactNode, strong?: boolean}) => (
	<div className="flex justify-between" style={{padding: '.7rem 0', borderBottom: '1px solid var(--gray-pale, #e2e8f0)', gap: '1rem'}}>
		<span style={{color: '#64748b'}}>{label}</span><span style={{fontWeight: strong ? 600 : 500, textAlign: 'right'}}>{children}</span>
	</div>
)

const PenaltyDetail = () => {
	const {id} = useParams()
	const navigate = useNavigate()
	const {user} = useAppContext()
	const leader = isLeader(user)
	const {addParams} = useSearchParams()
	const queryClient = useQueryClient()
	const {data: p, refetch} = useData<Row>(`${API}/penalties/${id}`, !!id)
	if (!p) return null
	const done = () => {
		refreshKeys(queryClient, API)
		refetch()
	}
	const act = (action: string, body: Row = {}) => interceptor.post(`${API}/penalties/${p.id}/${action}`, body).then(() => {
		showMessage('Saqlandi', 'success')
		done()
	})
	const [effLabel, sign, effHow] = EFFECT[p.subject] ?? ['-', '', '']
	const left = Number(p.amount) - Number(p.collected_amount)
	const canCollect = ['approved', 'applied', 'partially_collected'].includes(p.status) && !p.employee
	return (
		<Page>
			<PageTitle title={`${p.number} — ${p.subject_name}`}>
				<div className="flex gap-lg align-center">
					<Button theme={BUTTON_THEME.OUTLINE} onClick={() => navigate(`/acc/staff/penalties?subject=${p.subject}`)}>Back</Button>
					{['calculated', 'disputed'].includes(p.status) && <>
						<Button theme={BUTTON_THEME.OUTLINE} onClick={() => navigate('edit')}>Tahrirlash</Button>
						<Button onClick={() => act('submit')}>Tasdiqlashga yuborish</Button>
					</>}
					{['calculated', 'pending', 'approved'].includes(p.status) &&
						<Button theme={BUTTON_THEME.OUTLINE} onClick={() => addParams({modal: 'dispute', target: p.id})}>Nizoli deb belgilash</Button>}
					{leader && p.status === 'pending' && <>
						<Button theme={BUTTON_THEME.DANGER_OUTLINE} onClick={() => addParams({modal: 'reject', target: p.id})}>Rad etish</Button>
						<Button onClick={() => act('approve')}>Tasdiqlash</Button>
					</>}
					{canCollect && <Button onClick={() => act('collect', {amount: left})}>Undirildi deb belgilash</Button>}
				</div>
			</PageTitle>
			<div style={{overflowY: 'auto', flex: 1, minHeight: 0}}>
				<Card screen={false} style={{padding: '1.25rem 1.5rem', marginBottom: '1rem'}}>
					<div style={{color: '#64748b', fontSize: '.875rem', marginBottom: '1rem'}}>
						{[p.subject_display, p.reason_display, p.basis, p.order_name, date(p.date)].filter(Boolean).join(' · ')}
					</div>
					<Stepper status={p.status}/>
					{p.review_comment && <Note style={{marginTop: '1rem', background: '#fff7ed', color: '#9a3412'}}>Izoh: {p.review_comment}</Note>}
				</Card>
				<div style={{display: 'grid', gap: '1rem', gridTemplateColumns: 'minmax(0, 2fr) minmax(18rem, 1fr)'}}>
					<div className="flex flex-col" style={{gap: '1rem'}}>
						<Card screen={false} style={{padding: '1.25rem 1.5rem'}}>
							<b>Avtomatik hisob-kitob</b>
							{Number(p.base_amount) > 0 && <Line label={p.subject === 'supplier' ? 'Partiya qiymati' : 'Asos summa'}>{cur(p.base_amount)}</Line>}
							{Number(p.quantity) > 0 && <Line label="Miqdor">{money(p.quantity)}</Line>}
							{p.description && <Line label="Tafsilot">{p.description}</Line>}
							<Line label="Hisoblash usuli">{p.method_display}</Line>
							<Line label="Stavka / formula">{p.calc_text}{p.cap_percent ? ` · maksimal ${Number(p.cap_percent)}%` : ''}</Line>
							<div className="flex justify-between align-center" style={{margin: '1rem 0', padding: '1rem 1.25rem', background: '#fef2f2', borderRadius: '.625rem'}}>
								<b>Hisoblangan jarima</b><b style={{fontSize: '1.5rem', color: '#b91c1c'}}>{cur(p.calculated_amount)}</b>
							</div>
							{p.override_reason && <>
								<Line label="Qo‘lda o‘zgartirilgan summa" strong>{cur(p.amount)}</Line>
								<Line label="O‘zgartirish sababi">{p.override_reason}</Line>
							</>}
						</Card>
						<Card screen={false} style={{padding: '1.25rem 1.5rem'}}>
							<b>Dalil va hujjatlar</b>
							{(p.documents_info ?? []).length ? (p.documents_info as Row[]).map(d => (
								<Line key={d.id} label={d.name}>{d.file ? <a href={d.file} target="_blank" rel="noreferrer">Ko‘rish</a> : '-'}</Line>
							)) : <div style={{color: '#94a3b8', marginTop: '.5rem'}}>Hujjat biriktirilmagan</div>}
						</Card>
						<Card screen={false} style={{padding: '1.25rem 1.5rem'}}>
							<b>Jarima vakolatlari — kim kiritadi, kim tasdiqlaydi</b>
							{RULES.map(([t, who]) => <Line key={t} label={t}>{who} → <span style={{color: '#1d4ed8'}}>Rahbar</span></Line>)}
							<div style={{color: '#64748b', fontSize: '.85rem', marginTop: '.75rem'}}>Jarimani kirituvchi uni o‘zi tasdiqlay olmaydi. Avtomatik hisoblangan summa qo‘lda o‘zgartirilsa, sababi majburiy.</div>
						</Card>
					</div>
					<div className="flex flex-col" style={{gap: '1rem'}}>
						<Card screen={false} style={{padding: '1.25rem 1.5rem'}}>
							<b>Moliyaviy ta’sir</b>
							<Line label={effLabel}><span style={{color: sign === '+' ? '#b91c1c' : '#15803d'}}>{sign} {cur(p.amount)}</span></Line>
							<Line label="Hisobga olinadi">Tasdiqlangandan keyin</Line>
							<Line label="Undirish usuli">{effHow}{p.deduct_period ? ` · ${String(p.deduct_period).slice(5, 7)}.${String(p.deduct_period).slice(0, 4)}` : ''}</Line>
							<Line label="Undirilgan / qoldiq">{money(p.collected_amount)} / {money(Math.max(left, 0))}</Line>
						</Card>
						<Card screen={false} style={{padding: '1.25rem 1.5rem'}}>
							<b>Kim qo‘shdi va kim tasdiqlaydi</b>
							<div style={{color: '#64748b', fontSize: '.8rem', marginBottom: '.75rem'}}>Har bir amal audit tarixida saqlanadi</div>
							{(p.events ?? []).map((e: Row, i: number) => (
								<div key={i} className="flex" style={{gap: '.75rem', marginBottom: '.85rem'}}>
									<span style={{width: '1.3rem', height: '1.3rem', borderRadius: '50%', background: '#16a34a', color: '#fff', fontSize: '.7rem',
										display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>✓</span>
									<div style={{flex: 1}}>
										<div className="flex justify-between"><span>{e.label}</span>
											<span style={{color: '#94a3b8', fontSize: '.8rem'}}>{new Date(e.at).toLocaleString('ru-RU', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'})}</span></div>
										<div style={{color: '#64748b', fontSize: '.8rem'}}>{[e.user, e.note].filter(Boolean).join(' · ')}</div>
									</div>
								</div>
							))}
							{p.status === 'pending' && <div style={{color: '#2563eb', fontSize: '.9rem'}}>Tasdiqlash kutilmoqda · Rahbar</div>}
						</Card>
						<Note>Jarima avtomatik hisoblanadi, lekin avtomatik tasdiqlanmaydi. Tasdiqlangan jarima tarixi saqlanadi.</Note>
					</div>
				</div>
			</div>
			<ReasonModal id="reject" title="Jarimani rad etish" label="Sabab" field="comment" button="Rad etish" url={(t) => `${API}/penalties/${t}/reject`} onDone={done}/>
			<ReasonModal id="dispute" title="Nizoli deb belgilash" label="Nizo sababi" field="comment" button="Saqlash" danger={false}
			             url={(t) => `${API}/penalties/${t}/dispute`} onDone={done}/>
		</Page>
	)
}

export default PenaltyDetail
