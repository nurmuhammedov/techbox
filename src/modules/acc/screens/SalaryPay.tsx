import {Button, Card, DatePicker, Form, Input, NumberFormattedInput, PageTitle, Select} from 'components'
import {BUTTON_THEME, FIELD} from 'constants/fields'
import {useData, useSearchParams} from 'hooks'
import interceptor from 'libraries/interceptor'
import {useEffect, useMemo, useState} from 'react'
import {useNavigate} from 'react-router-dom'
import {showMessage} from 'utilities/alert'
import {getSelectValue} from 'utilities/common'
import {API, AsideTitle, cur, DEPARTMENTS, Fact, money, Note, num, Page, PAYMENT_METHODS, StatusBadge, thisMonth, today} from '../helpers'

type Row = Record<string, any>
const KINDS = [{value: 'final', label: 'Oylik maosh (yakuniy hisob)'}, {value: 'advance', label: 'Avans'}]
const TH = {textAlign: 'left' as const, padding: '.6rem .8rem', fontSize: '.75rem', color: '#64748b', textTransform: 'uppercase' as const, fontWeight: 600}
const TD = {padding: '.6rem .8rem', borderTop: '1px solid var(--gray-pale, #e2e8f0)', fontSize: '.9rem'}

// Bir nechta xodimga bitta to'lov: yakuniyda faqat tasdiqlangan maosh, qoldiqdan ortiq emas
const SalaryPay = () => {
	const navigate = useNavigate()
	const {paramsObject: {month: m}} = useSearchParams()
	const [f, setF] = useState<Row>({kind: 'final', month: m || thisMonth(), date: today(), payment_method: undefined, account: undefined,
		department: '', document_number: '', comment: ''})
	const [amounts, setAmounts] = useState<Record<number, string>>({})
	const [extra, setExtra] = useState<{employee?: number, amount: string}[]>([{amount: ''}])
	const [busy, setBusy] = useState(false)
	const {data: rows = []} = useData<Row[]>(`${API}/payrolls/payable`, f.kind === 'final', {month: f.month, department: f.department || undefined})
	const {data: accounts = []} = useData<Row[]>(`${API}/accounts/select`, true, {currency: 'uzs'})
	const {data: employees = []} = useData<Row[]>(`${API}/employees/select`, f.kind === 'advance')
	useEffect(() => {
		setAmounts(Object.fromEntries((rows as Row[]).filter(r => r.payable).map(r => [r.employee, String(Number(r.left))])))
	}, [rows])
	const accOpts = (accounts as Row[]).map(a => ({value: a.value, label: `${a.label} · ${cur(a.balance)}`}))
	const account = (accounts as Row[]).find(a => a.value === f.account)
	const lines = useMemo(() => f.kind === 'final'
		? Object.entries(amounts).filter(([, v]) => Number(num(v)) > 0).map(([e, v]) => ({employee: Number(e), amount: num(v)}))
		: extra.filter(x => x.employee && Number(num(x.amount)) > 0).map(x => ({employee: x.employee, amount: num(x.amount)})), [f.kind, amounts, extra])
	const sum = lines.reduce((a, l) => a + Number(l.amount), 0)
	const approvedSum = (rows as Row[]).filter(r => r.payable).reduce((a, r) => a + Number(r.total), 0)
	const paidBefore = (rows as Row[]).filter(r => r.payable).reduce((a, r) => a + Number(r.paid), 0)
	const set = (k: string) => (v: unknown) => setF({...f, [k]: v})

	const submit = () => {
		if (!f.account || !f.payment_method || !lines.length) return showMessage('Hisob, to‘lov usuli va kamida bitta xodimni kiriting', 'alert')
		setBusy(true)
		interceptor.post(`${API}/salary-payments`, {kind: f.kind, period: `${f.month}-01`, date: f.date, payment_method: f.payment_method,
			account: f.account, department: f.department || '', document_number: f.document_number, comment: f.comment, lines})
			.then(() => {
				showMessage('To‘lov saqlandi', 'success')
				navigate(`/acc/staff/payroll?tab=payments&month=${f.month}`)
			})
			.finally(() => setBusy(false))
	}
	const empOpts = (employees as Row[]).map(e => ({value: e.value, label: e.label}))

	return (
		<Page>
			<PageTitle title="Maosh to‘lash">
				<div className="flex gap-lg align-center">
					<Button theme={BUTTON_THEME.OUTLINE} onClick={() => navigate('/acc/staff/payroll')}>Back</Button>
					<Button type={FIELD.BUTTON} disabled={busy} onClick={submit}>To‘lovni saqlash</Button>
				</div>
			</PageTitle>
			<div className="flex gap-lg flex-1" style={{minHeight: 0, overflowY: 'auto'}}>
				<div className="flex flex-col gap-lg" style={{flex: 1, minWidth: 0}}>
					<Card screen={false} style={{padding: '1.5rem'}}>
						<Form className="grid gap-xl" onSubmit={(e) => e.preventDefault()}>
							<div className="span-4"><Select id="kind" label="To‘lov turi *" options={KINDS} value={getSelectValue(KINDS, f.kind)}
							                               defaultValue={getSelectValue(KINDS, f.kind)} handleOnChange={set('kind')}/></div>
							<div className="span-4"><Input id="month" type="month" label="To‘lov davri *" value={f.month} onChange={(e) => set('month')(e.target.value)}/></div>
							<div className="span-4"><DatePicker id="date" label="To‘lov sanasi *" value={f.date} onChange={set('date')}/></div>
							<div className="span-4"><Select id="method" label="To‘lov usuli *" options={PAYMENT_METHODS} value={getSelectValue(PAYMENT_METHODS, f.payment_method)}
							                               defaultValue={getSelectValue(PAYMENT_METHODS, f.payment_method)} handleOnChange={set('payment_method')}/></div>
							<div className="span-4"><Select id="account" label="Qaysi hisobdan *" options={accOpts} value={getSelectValue(accOpts, f.account)}
							                               defaultValue={getSelectValue(accOpts, f.account)} handleOnChange={set('account')}/></div>
							<div className="span-4"><Input id="doc" label="Hujjat raqami" value={f.document_number} onChange={(e) => set('document_number')(e.target.value)}/></div>
							<div className="span-4"><Select id="dept" label="Bo‘lim" options={[{value: '', label: 'Barcha bo‘limlar'}, ...DEPARTMENTS]}
							                               value={getSelectValue(DEPARTMENTS, f.department)} defaultValue={getSelectValue(DEPARTMENTS, f.department)}
							                               handleOnChange={set('department')}/></div>
							<div className="span-8"><Input id="comment" label="Izoh" value={f.comment} onChange={(e) => set('comment')(e.target.value)}/></div>
						</Form>
					</Card>
					<Card screen={false} style={{padding: '1.25rem 1.5rem'}}>
						<b>Xodimlar bo‘yicha to‘lov</b>
						<div style={{color: '#64748b', fontSize: '.85rem', margin: '.3rem 0 .8rem'}}>
							{f.kind === 'final'
								? 'Faqat tasdiqlangan maosh to‘lanadi. «Hozir to‘lanadi» ustuniga summani kiriting — qoldiqdan ortiq summa kiritib bo‘lmaydi.'
								: 'Avans shu oy maoshidan avtomatik ushlanadi. Maoshi tasdiqlangan xodimga avans berilmaydi.'}
						</div>
						{f.kind === 'final' ? (
							<table style={{width: '100%', borderCollapse: 'collapse'}}>
								<thead><tr><th style={TH}>Xodim</th><th style={TH}>Yakuniy maosh</th><th style={TH}>Avval to‘langan</th>
									<th style={TH}>Hozir to‘lanadi</th><th style={TH}>Qoldiq</th></tr></thead>
								<tbody>
								{(rows as Row[]).map(r => {
									const now = Number(num(amounts[r.employee] ?? 0))
									const left = Number(r.left) - now
									return (
										<tr key={r.payroll}>
											<td style={TD}><div>{r.employee_name}</div><div style={{fontSize: '.8rem'}}>{r.position_name} · <StatusBadge status={r.status}/></div></td>
											<td style={TD}>{money(r.total)}</td><td style={TD}>{money(r.paid)}</td>
											<td style={{...TD, width: '13rem'}}>
												{r.payable ? <NumberFormattedInput id={`a-${r.employee}`} value={amounts[r.employee] ?? ''} allowDecimals disableGroupSeparators={false}
												                                   onChange={(v) => setAmounts({...amounts, [r.employee]: v})}/> : '—'}
											</td>
											<td style={{...TD, color: !r.payable ? '#94a3b8' : left < 0 ? '#b91c1c' : left === 0 ? '#15803d' : '#b91c1c'}}>
												{!r.payable ? '—' : left === 0 ? '0 · to‘liq' : money(left)}
											</td>
										</tr>
									)
								})}
								{!(rows as Row[]).length && <tr><td style={TD} colSpan={5}>
									Bu oy uchun tasdiqlangan maosh yo‘q. Yakuniy maosh faqat tasdiqlangan xodimlarga to‘lanadi:
									1) xodimga maosh sharti kiritiladi, 2) «Maoshni hisoblash», 3) «Tasdiqlashga yuborish», 4) Rahbar tasdiqlaydi.{' '}
									<a href={`/acc/staff/payroll?month=${f.month}`} style={{color: '#1d4ed8'}}>Maoshlar sahifasiga o‘tish</a>.
									Avans uchun yuqorida to‘lov turini «Avans» qiling — xodimni o‘zingiz tanlaysiz.
								</td></tr>}
								<tr><td style={{...TD, fontWeight: 600}}>Jami · {lines.length} nafar to‘lanadi</td><td style={TD}/><td style={TD}/>
									<td style={{...TD, fontWeight: 600}}>{money(sum)}</td><td style={TD}/></tr>
								</tbody>
							</table>
						) : (
							<div className="flex flex-col" style={{gap: '.75rem'}}>
								{extra.map((x, i) => (
									<div key={i} className="flex gap-lg align-center">
										<div style={{flex: 2}}><Select id={`emp-${i}`} options={empOpts} value={getSelectValue(empOpts, x.employee)}
										                               defaultValue={getSelectValue(empOpts, x.employee)}
										                               handleOnChange={(v) => setExtra(extra.map((y, j) => j === i ? {...y, employee: v as number} : y))}/></div>
										<div style={{flex: 1}}><NumberFormattedInput id={`adv-${i}`} value={x.amount} allowDecimals disableGroupSeparators={false} placeholder="Summa"
										                                             onChange={(v) => setExtra(extra.map((y, j) => j === i ? {...y, amount: v} : y))}/></div>
									</div>
								))}
								<div><Button mini theme={BUTTON_THEME.OUTLINE} onClick={() => setExtra([...extra, {amount: ''}])}>+ Xodim qo‘shish</Button></div>
							</div>
						)}
					</Card>
				</div>
				<div className="flex flex-col" style={{width: '26rem', flexShrink: 0, gap: '1rem'}}>
					<Card screen={false} style={{padding: '1.5rem'}}>
						<AsideTitle>To‘lov xulosasi</AsideTitle>
						<Fact label="Tanlangan xodimlar" value={`${lines.length} nafar`}/>
						{f.kind === 'final' && <><Fact label="Tasdiqlangan summa" value={cur(approvedSum)}/><Fact label="Avval to‘langan" value={cur(paidBefore)}/></>}
						<Fact label="Hozir to‘lanadi" value={<span style={{color: '#1d4ed8'}}>{cur(sum)}</span>}/>
						{account && <Fact label={`Hisobda qoladi (${account.label})`} value={<span style={{color: Number(account.balance) - sum < 0 ? '#b91c1c' : undefined}}>
							{cur(Number(account.balance) - sum)}</span>}/>}
					</Card>
					<Note>To‘lov saqlanganda kassa yoki bankdan «Maoshlar» chiqimi avtomatik yoziladi. Saqlangan to‘lov o‘chirilmaydi — faqat teskari operatsiya (bekor qilish) orqali qaytariladi.</Note>
				</div>
			</div>
		</Page>
	)
}

export default SalaryPay
