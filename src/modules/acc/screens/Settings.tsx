import {Button, Card, Form, Input, NumberFormattedInput, PageTitle, ReactTable} from 'components'
import {BUTTON_THEME} from 'constants/fields'
import {useData} from 'hooks'
import interceptor from 'libraries/interceptor'
import {useEffect, useMemo, useState} from 'react'
import {Column} from 'react-table'
import {showMessage} from 'utilities/alert'
import {API, Badge, money, num, Page} from '../helpers'

type Row = Record<string, any> & {id: string | number}
type Rec = Record<string, any>

const Settings = () => {
	const {data: s, refetch} = useData<Rec>(`${API}/settings`)
	const {data: cats = [], refetch: refetchCats} = useData<Row[]>(`${API}/categories`)
	const [f, setF] = useState<Rec>({})
	const [sub, setSub] = useState<Record<string, string>>({})
	const [budget, setBudget] = useState<Record<string, string>>({})
	useEffect(() => {
		if (s) setF(s)
	}, [s])
	useEffect(() => {
		setBudget(Object.fromEntries((cats as Row[]).map(c => [c.id, c.budget_limit ? String(Number(c.budget_limit)) : ''])))
	}, [cats])
	// bo'sh qarz limiti — cheklov yo'q (null)
	const save = () => interceptor.patch(`${API}/settings`, Object.fromEntries(Object.entries(f).map(([k, v]) =>
		[k, k === 'default_credit_limit' && num(v) === '' ? null : num(v)])))
		.then(() => {
			showMessage('Saqlandi', 'success')
			refetch()
		})
	const addSub = (c: Row) => {
		const name = (sub[String(c.id)] ?? '').trim()
		if (!name) return
		interceptor.post(`${API}/subcategories`, {category: c.id, name}).then(() => {
			setSub({...sub, [String(c.id)]: ''})
			refetchCats()
		})
	}
	const toggle = (x: Row) => interceptor.patch(`${API}/subcategories/${x.id}`, {is_active: !x.is_active}).then(() => refetchCats())
	const saveBudget = (c: Row) => interceptor.patch(`${API}/categories/${c.id}`, {budget_limit: num(budget[String(c.id)]) || null})
		.then(() => {
			showMessage('Saqlandi', 'success')
			refetchCats()
		})
	const columns = useMemo<Column<Row>[]>(() => [
		{Header: 'Kategoriya', accessor: (c: Row) => c.name},
		{Header: 'Sub-kategoriyalar', accessor: (c: Row) => (
			<div className="flex align-center" style={{gap: '.4rem', flexWrap: 'wrap'}}>
				{c.subcategories.map((x: Row) => (
					<button key={x.id} type="button" title={x.is_active ? 'Nofaol qilish' : 'Faollashtirish'} onClick={() => toggle(x)}
					        style={{background: 'none', border: 0, padding: 0, cursor: 'pointer'}}>
						<Badge label={x.name} color={x.is_active ? '#1d4ed8' : '#94a3b8'}/>
					</button>
				))}
				<div style={{width: '12rem'}}><Input id={`sub-${c.id}`} placeholder="+ yangi" value={sub[String(c.id)] ?? ''}
				                                   onChange={(e) => setSub({...sub, [String(c.id)]: e.target.value})}
				                                   onKeyDown={(e) => e.key === 'Enter' && addSub(c)}/></div>
			</div>
		)},
		{Header: 'Oylik budjet limiti', accessor: (c: Row) => (
			<div className="flex align-center gap-lg">
				<div style={{width: '12rem'}}><NumberFormattedInput id={`b-${c.id}`} value={budget[String(c.id)] ?? ''} allowDecimals disableGroupSeparators={false}
				                                                  placeholder={c.budget_limit ? money(c.budget_limit) : 'yo‘q'}
				                                                  onChange={(v) => setBudget({...budget, [String(c.id)]: v})}/></div>
				<Button mini theme={BUTTON_THEME.OUTLINE} onClick={() => saveBudget(c)}>Saqlash</Button>
			</div>
		)}
	], [sub, budget]) // eslint-disable-line
	const field = (k: string, label: string) => (
		<div className="span-3"><NumberFormattedInput id={k} label={label} value={f[k] ?? ''} allowDecimals disableGroupSeparators={false}
		                                              onChange={(v) => setF({...f, [k]: v})}/></div>
	)
	return (
		<Page>
			<PageTitle><Button onClick={save}>Saqlash</Button></PageTitle>
			<Card screen={false} style={{padding: '1.5rem', marginBottom: '1rem'}}>
				<Form className="grid gap-xl" onSubmit={(e) => e.preventDefault()}>
					{field('tax_percent', 'Maoshdan soliq va ushlanmalar (%)')}
					{field('default_payment_term_days', 'Mijoz to‘lov muddati (kun)')}
					{field('work_days_norm', 'Oydagi ish kunlari')}
					{field('due_soon_days', '«Muddati yaqin» chegarasi (kun)')}
					{field('default_credit_limit', 'Mijoz qarz limiti, so‘m (bo‘sh — cheklovsiz)')}
				</Form>
			</Card>
			<Card>
				<ReactTable columns={columns} data={cats as Row[]}/>
			</Card>
		</Page>
	)
}

export default Settings
