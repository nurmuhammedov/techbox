import {Button, Card, DatePicker, Input, NumberFormattedInput, PageTitle} from 'components'
import {BUTTON_THEME} from 'constants/fields'
import {useData} from 'hooks'
import interceptor from 'libraries/interceptor'
import {useQueryClient} from '@tanstack/react-query'
import {useEffect, useState} from 'react'
import {useNavigate, useParams} from 'react-router-dom'
import {showMessage} from 'utilities/alert'
import {API, AsideTitle, Authority, cur, Fact, Leader, money, Note, num, Page, refreshKeys, today} from '../helpers'
import {FrBadge} from './Expeditor'

type Row = Record<string, any>
type Item = {name: string, unit: string, quantity: string, unit_price: string, receipt: Row | null}
const TH = {textAlign: 'left' as const, padding: '.6rem .6rem', fontSize: '.75rem', color: '#64748b', textTransform: 'uppercase' as const, fontWeight: 600}
const TD = {padding: '.45rem .6rem', borderTop: '1px solid var(--gray-pale, #e2e8f0)', fontSize: '.9rem', verticalAlign: 'middle' as const}
// Ixcham chek yuklash: bitta tugma, yuklangach «Bor»
const ReceiptButton = ({value, onChange, disabled}: {value: Row | null, onChange: (v: Row | null) => void, disabled?: boolean}) => {
	const [busy, setBusy] = useState(false)
	if (value) return <span className="flex align-center" style={{gap: '.4rem'}}><span style={{color: '#15803d'}}>Bor</span>
		{!disabled && <button type="button" style={{background: 'none', border: 0, color: '#b91c1c', cursor: 'pointer'}} onClick={() => onChange(null)}>×</button>}</span>
	if (disabled) return <span style={{color: '#b91c1c'}}>Yo‘q</span>
	return (
		<label style={{color: '#2563eb', cursor: 'pointer', whiteSpace: 'nowrap', fontSize: '.875rem'}}>
			{busy ? 'Yuklanmoqda…' : '+ Chek'}
			<input type="file" accept=".jpg,.jpeg,.png,.pdf" style={{display: 'none'}} onChange={(e) => {
				const f = e.target.files?.[0]
				if (!f) return
				const fd = new FormData()
				fd.append('file', f)
				fd.append('name', f.name)
				setBusy(true)
				interceptor.post('attachments/create', fd, {headers: {'Content-Type': 'multipart/form-data'}})
					.then((r) => onChange(r.data))
					.finally(() => setBusy(false))
			}}/>
		</label>
	)
}

const EMPTY: Item = {name: '', unit: 'kg', quantity: '', unit_price: '', receipt: null}

// ACC-06.2 Xarid hisoboti: ekspeditor sarflagan pul mahsulotma-mahsulot, chek bilan
const PurchaseReport = () => {
	const {id} = useParams()
	const navigate = useNavigate()
	const queryClient = useQueryClient()
	const {data: r, refetch} = useData<Row>(`${API}/fund-requests/${id}`, !!id)
	const [items, setItems] = useState<Item[]>([{...EMPTY}])
	const [pdate, setPdate] = useState<string | null>(today())
	const [remainder, setRemainder] = useState('return')
	useEffect(() => {
		if (!r) return
		if (r.items?.length) setItems(r.items.map((i: Row) => ({name: i.name, unit: i.unit, quantity: String(Number(i.quantity)),
			unit_price: String(Number(i.unit_price)), receipt: i.receipt ? {id: i.receipt} : null})))
		if (r.purchase_date) setPdate(r.purchase_date)
		if (r.remainder_action) setRemainder(r.remainder_action)
	}, [r])
	if (!r) return null
	const editable = ['issued', 'reported'].includes(r.status)
	const spent = items.reduce((a, i) => a + Number(num(i.quantity) || 0) * Number(num(i.unit_price) || 0), 0)
	const left = Number(r.amount) - spent
	const withReceipt = items.filter(i => i.receipt).length
	const set = (k: number, f: keyof Item, v: unknown) => setItems(items.map((x, j) => j === k ? {...x, [f]: v} : x))
	const done = () => {
		refreshKeys(queryClient, API)
		refetch()
	}
	const send = (draft: boolean) => interceptor.post(`${API}/fund-requests/${id}/report`, {
		purchase_date: pdate, remainder_action: remainder, as_draft: draft,
		items: items.filter(i => i.name.trim()).map(i => ({name: i.name.trim(), unit: i.unit || 'dona', quantity: num(i.quantity),
			unit_price: num(i.unit_price), receipt: i.receipt?.id ?? null}))
	}).then(() => {
		showMessage(draft ? 'Qoralama saqlandi' : 'Hisobot topshirildi', 'success')
		done()
	})
	const verify = () => interceptor.post(`${API}/fund-requests/${id}/verify`, {remainder_action: remainder}).then(() => {
		showMessage('Hisobot tekshirildi', 'success')
		done()
	})
	return (
		<Page>
			<PageTitle title={`Xarid hisoboti ${r.number}`}>
				<div className="flex gap-lg align-center">
					<Button theme={BUTTON_THEME.OUTLINE} onClick={() => navigate('/acc/staff/expeditor')}>Back</Button>
					{editable && <Button theme={BUTTON_THEME.OUTLINE} onClick={() => send(true)}>Qoralama</Button>}
					{r.status === 'issued' && <Button onClick={() => send(false)}>Hisobotni topshirish</Button>}
					{r.status === 'reported' && <Button onClick={verify}>Tekshirildi — tasdiqlash</Button>}
				</div>
			</PageTitle>
			<div className="flex gap-lg flex-1" style={{minHeight: 0, overflowY: 'auto'}}>
				<div className="flex flex-col gap-lg" style={{flex: 1, minWidth: 0}}>
					<Card screen={false} style={{padding: '1.5rem'}}>
						<div style={{color: '#64748b', fontSize: '.875rem', marginBottom: '1rem'}}>
							Ekspeditor: {r.expeditor_name} · Maqsad: {r.purpose} · Ajratilgan: {cur(r.amount)} · <FrBadge s={r.status}/>
						</div>
						<div className="grid gap-xl">
							<div className="span-4"><DatePicker id="pdate" label="Xarid sanasi *" value={pdate} onChange={setPdate} disabled={!editable}/></div>
							<div className="span-4"><Input id="exp" label="Ekspeditor" value={r.expeditor_name} disabled/></div>
							<div className="span-4"><Input id="purpose" label="Xarid maqsadi" value={r.purpose} disabled/></div>
						</div>
					</Card>
					<Card screen={false} style={{padding: '1.25rem 1.5rem'}}>
						<b>Xarid ro‘yxati</b>
						<table style={{width: '100%', borderCollapse: 'collapse', marginTop: '.75rem'}}>
							<thead><tr><th style={TH}>Mahsulot</th><th style={TH}>O‘lchov</th><th style={TH}>Miqdor</th><th style={TH}>Birlik narxi</th>
								<th style={TH}>Jami</th><th style={TH}>Chek</th><th style={TH}/></tr></thead>
							<tbody>
							{items.map((i, k) => (
								<tr key={k}>
									<td style={TD}><Input id={`n${k}`} value={i.name} disabled={!editable} onChange={(e) => set(k, 'name', e.target.value)}/></td>
									<td style={{...TD, width: '5.5rem'}}><Input id={`u${k}`} value={i.unit} disabled={!editable} onChange={(e) => set(k, 'unit', e.target.value)}/></td>
									<td style={{...TD, width: '7rem'}}><NumberFormattedInput id={`q${k}`} value={i.quantity} allowDecimals disableGroupSeparators={false}
									                                                        disabled={!editable} onChange={(v) => set(k, 'quantity', v)}/></td>
									<td style={{...TD, width: '11rem', minWidth: '9rem'}}><NumberFormattedInput id={`p${k}`} value={i.unit_price} allowDecimals disableGroupSeparators={false}
									                                                         disabled={!editable} onChange={(v) => set(k, 'unit_price', v)}/></td>
									<td style={{...TD, whiteSpace: 'nowrap'}}>{money(Number(num(i.quantity) || 0) * Number(num(i.unit_price) || 0))}</td>
									<td style={{...TD, width: '6rem'}}><ReceiptButton value={i.receipt} disabled={!editable} onChange={(v) => set(k, 'receipt', v)}/></td>
									<td style={TD}>{editable && items.length > 1 &&
										<Button mini theme={BUTTON_THEME.DANGER_OUTLINE} onClick={() => setItems(items.filter((_, j) => j !== k))}>×</Button>}</td>
								</tr>
							))}
							</tbody>
						</table>
						{editable && <div style={{marginTop: '.75rem'}}><Button mini theme={BUTTON_THEME.OUTLINE} onClick={() => setItems([...items, {...EMPTY}])}>+ Mahsulot qo‘shish</Button></div>}
					</Card>
				</div>
				<div className="flex flex-col" style={{width: '21rem', flexShrink: 0, gap: '1rem'}}>
					<Card screen={false} style={{padding: '1.5rem'}}>
						<AsideTitle>Mablag‘ hisob-kitobi</AsideTitle>
						<Fact label="Ajratilgan mablag‘" value={cur(r.amount)}/>
						<Fact label="Xarajat (hisobot bo‘yicha)" value={<span style={{color: spent > Number(r.amount) ? '#b91c1c' : '#b91c1c'}}>{cur(spent)}</span>}/>
						<Fact label="Qoldiq" value={<span style={{color: left < 0 ? '#b91c1c' : '#15803d'}}>{cur(left)}</span>}/>
						<Note>Qoldiq = Ajratilgan mablag‘ − Tasdiqlangan xarajat.</Note>
					</Card>
					<Card screen={false} style={{padding: '1.5rem'}}>
						<AsideTitle>Qoldiq bilan nima qilinadi</AsideTitle>
						{[['return', 'Qaytarish (kassaga)'], ['carry', 'Keyingi davrga o‘tkazish']].map(([k, l]) => (
							<label key={k} className="flex align-center" style={{gap: '.5rem', marginBottom: '.6rem', cursor: 'pointer'}}>
								<input type="radio" checked={remainder === k} disabled={!['issued', 'reported'].includes(r.status)} onChange={() => setRemainder(k)}/>{l}
							</label>
						))}
					</Card>
					<Card screen={false} style={{padding: '1.5rem'}}>
						<AsideTitle>Tekshiruv (buxgalter)</AsideTitle>
						<Fact label="Cheklar soni" value={<span style={{color: withReceipt === items.length ? '#15803d' : '#b45309'}}>{withReceipt} / {items.length}</span>}/>
						<Fact label="Hisobot holati" value={<FrBadge s={r.status}/>}/>
					</Card>
					<Authority rows={[['So‘rov kiritadi', 'Buxgalter'], ['Tasdiqlaydi', <Leader key="l"/>], ['Pul beradi', 'Buxgalter (kassadan)'],
						['Hisobotni tekshiradi', 'Buxgalter']]}
					           note="So‘rovni yaratgan kishi uni tasdiqlay olmaydi. Tekshirilgan hisobot «Ovqatlanish» chiqimiga avtomatik tushadi."/>
				</div>
			</div>
		</Page>
	)
}

export default PurchaseReport
