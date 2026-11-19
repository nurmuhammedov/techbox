import {Plus} from 'assets/icons'
import {Button, DetailButton, EditButton, Form, Modal, NumberFormattedInput, PageTitle, Select, Tab} from 'components'
import {BUTTON_THEME, FIELD} from 'constants/fields'
import {useAppContext, useData, useSearchParams} from 'hooks'
import interceptor from 'libraries/interceptor'
import {useQueryClient} from '@tanstack/react-query'
import {useEffect, useMemo, useState} from 'react'
import {useNavigate} from 'react-router-dom'
import {Column} from 'react-table'
import {showMessage} from 'utilities/alert'
import {getSelectValue} from 'utilities/common'
import DataTable from '../components/DataTable'
import {FilterRow, MonthFilter, QuerySelect, SearchFilter, useMonth} from '../components/Filters'
import ReasonModal from '../components/ReasonModal'
import {
	API, cur, date, DEPARTMENTS, isLeader, Money, money, num, Page, refreshKeys, SALARY_TYPES, StatCard, Stats,
	statusOptions, StatusBadge, PAGE_FONT
} from '../helpers'

type Row = Record<string, any>
const big = (v: unknown) => <span style={{fontSize: '1.375rem'}}>{cur(v ?? 0)}</span>

// Maosh sharti: tur, stavkalar, bo'lim — xodim kartasidagi asos
const ProfileModal = ({row, onDone}: {row: Row | null, onDone: () => void}) => {
	const {removeParams} = useSearchParams()
	const [f, setF] = useState<Row>({})
	useEffect(() => {
		if (row) setF({salary_type: row.salary_type ?? 'monthly', base_salary: row.base_salary ?? '', daily_rate: row.daily_rate ?? '',
			trip_rate: row.trip_rate ?? '', department: row.department ?? '', is_active: row.is_active ?? true})
	}, [row])
	const close = () => removeParams('modal')
	const save = () => interceptor.post(`${API}/salary-profiles`, {
		employee: row?.employee, ...f, is_active: true,
		base_salary: num(f.base_salary) || '0', daily_rate: num(f.daily_rate) || '0', trip_rate: num(f.trip_rate) || '0'
	}).then(() => {
		showMessage('Saqlandi', 'success')
		onDone()
		close()
	})
	const t = f.salary_type
	const field = (k: string, label: string) => (
		<div className="span-4"><NumberFormattedInput id={k} label={label} value={f[k] ?? ''} allowDecimals disableGroupSeparators={false}
		                                              onChange={(v) => setF({...f, [k]: v})}/></div>
	)
	return (
		<Modal title={row ? `${row.employee_name} — maosh sharti` : ''} id="profile" onClose={close} style={{width: '56rem', height: '30rem'}}>
			<Form className="grid gap-xl" onSubmit={(e) => {
				e.preventDefault()
				save()
			}}>
				<div className="span-6"><Select id="salary_type" label="Maosh turi" options={SALARY_TYPES} value={getSelectValue(SALARY_TYPES, t)}
				                               defaultValue={getSelectValue(SALARY_TYPES, t)} handleOnChange={(v) => setF({...f, salary_type: v})}/></div>
				<div className="span-6"><Select id="department" label="Bo‘lim" options={DEPARTMENTS} value={getSelectValue(DEPARTMENTS, f.department)}
				                               defaultValue={getSelectValue(DEPARTMENTS, f.department)} handleOnChange={(v) => setF({...f, department: v})}/></div>
				{(t === 'monthly' || t === 'monthly_trips') && field('base_salary', 'Oylik maosh')}
				{t === 'daily' && field('daily_rate', 'Kunlik stavka')}
				{t === 'monthly_trips' && field('trip_rate', 'Bir qatnov uchun bonus')}
				{(t === 'piecework' || t === 'percent') && <div className="span-12" style={{color: '#64748b'}}>
					Ishbay va foiz summasi har oy hisob-kitobda qo‘lda kiritiladi.</div>}
				<div className="span-12 flex justify-end gap-lg">
					<Button type={FIELD.BUTTON} theme={BUTTON_THEME.OUTLINE} onClick={close}>Bekor qilish</Button>
					<Button type={FIELD.SUBMIT}>Saqlash</Button>
				</div>
			</Form>
		</Modal>
	)
}

const Payroll = () => {
	const navigate = useNavigate()
	const {user} = useAppContext()
	const leader = isLeader(user)
	const queryClient = useQueryClient()
	const refresh = () => refreshKeys(queryClient, API)
	const {paramsObject: {tab = 'payrolls', search, status, salary_type, department, kind}, addParams} = useSearchParams()
	const month = useMonth()
	const params = {search, status, salary_type, department, ...month}
	const {data: s} = useData<Row>(`${API}/payrolls/summary`, true, params)
	const [profile, setProfile] = useState<Row | null>(null)
	const [payment, setPayment] = useState<Row | null>(null)
	const {data: page} = useData<Row>(`${API}/payrolls`, tab === 'payrolls', {...params, page_size: 1000})

	const calculate = () => interceptor.post(`${API}/payrolls/calculate`, month).then((r) => {
		showMessage(`${r.data.calculated} ta xodim hisoblandi${r.data.skipped?.length ? `, ${r.data.skipped.length} ta tasdiqlangani o‘tkazib yuborildi` : ''}`, 'success')
		refresh()
	})
	const submitAll = () => {
		const ids = ((page?.results ?? []) as Row[]).filter(p => p.status === 'calculated').map(p => p.id)
		if (!ids.length) return showMessage('Yuboriladigan hisoblangan maosh yo‘q', 'alert')
		interceptor.post(`${API}/payrolls/submit`, {ids}).then(() => {
			showMessage(`${ids.length} ta maosh tasdiqlashga yuborildi`, 'success')
			refresh()
		})
	}
	const approve = (r: Row) => interceptor.post(`${API}/payrolls/${r.id}/approve`, {}).then(() => {
		showMessage('Tasdiqlandi', 'success')
		refresh()
	})

	const payrollCols = useMemo<Column<Row>[]>(() => [
		{Header: 'Xodim F.I.Sh.', accessor: (r: Row) => r.employee_name},
		{Header: 'Lavozim', accessor: (r: Row) => r.position_name || '-'},
		{Header: 'Maosh turi', accessor: (r: Row) => r.salary_type_display},
		{Header: 'Asosiy', accessor: (r: Row) => Number(r.base_amount) ? money(r.base_amount) : '—'},
		{Header: 'Bonus', accessor: (r: Row) => money(Number(r.bonus) + Number(r.kpi_bonus) + Number(r.trip_bonus) + Number(r.extra) + Number(r.manual_amount))},
		{Header: 'Jarima', accessor: (r: Row) => money(r.penalties)},
		{Header: 'Avans', accessor: (r: Row) => money(r.advances)},
		{Header: 'Yakuniy', accessor: (r: Row) => <b><Money v={r.total}/></b>},
		{Header: 'Status', accessor: (r: Row) => <StatusBadge status={r.status}/>},
		{
			Header: 'Amallar', accessor: (r: Row) => (
				<div className="flex items-start gap-lg" style={{whiteSpace: 'nowrap'}}>
					<DetailButton onClick={() => navigate(`${r.id}`)}/>
					{leader && r.status === 'pending' && <>
						<Button mini onClick={() => approve(r)}>Tasdiqlash</Button>
						<Button mini theme={BUTTON_THEME.DANGER_OUTLINE} onClick={() => addParams({modal: 'reject-payroll', target: r.id})}>Rad etish</Button>
					</>}
				</div>
			)
		}
	], [leader, navigate, addParams]) // eslint-disable-line

	const profileCols = useMemo<Column<Row>[]>(() => [
		{Header: 'Xodim', accessor: (r: Row) => r.employee_name},
		{Header: 'Lavozim', accessor: (r: Row) => r.position_name || '-'},
		{Header: 'Bo‘lim', accessor: (r: Row) => r.department_display || '-'},
		{Header: 'Maosh turi', accessor: (r: Row) => r.salary_type_display || <span style={{color: '#b45309'}}>belgilanmagan</span>},
		{Header: 'Oylik', accessor: (r: Row) => Number(r.base_salary) ? money(r.base_salary) : '—'},
		{Header: 'Kunlik stavka', accessor: (r: Row) => Number(r.daily_rate) ? money(r.daily_rate) : '—'},
		{Header: 'Qatnov bonusi', accessor: (r: Row) => Number(r.trip_rate) ? money(r.trip_rate) : '—'},
		{Header: 'Amallar', accessor: (r: Row) => <EditButton onClick={() => {
			setProfile(r)
			addParams({modal: 'profile'})
		}}/>}
	], [addParams])

	const paymentCols = useMemo<Column<Row>[]>(() => [
		{Header: 'ID', accessor: (r: Row) => r.number},
		{Header: 'Sana', accessor: (r: Row) => date(r.date)},
		{Header: 'Turi', accessor: (r: Row) => r.kind_display},
		{Header: 'Davr', accessor: (r: Row) => String(r.period).slice(0, 7)},
		{Header: 'Xodimlar', accessor: (r: Row) => (
			<a style={{color: '#1d4ed8', cursor: 'pointer', whiteSpace: 'nowrap'}} onClick={() => {
				setPayment(r)
				addParams({modal: 'salary-lines'})
			}}>{r.employees.length} ta xodim</a>
		)},
		{Header: 'Summa', accessor: (r: Row) => <Money v={r.total}/>},
		{Header: 'To‘lov', accessor: (r: Row) => `${r.payment_method_display} · ${r.account_name}`},
		{Header: 'Status', accessor: (r: Row) => <StatusBadge status={r.status}/>},
		{Header: 'Amallar', accessor: (r: Row) => r.status === 'posted'
			? <Button mini theme={BUTTON_THEME.DANGER_OUTLINE} onClick={() => addParams({modal: 'cancel-salary', target: r.id})}>Bekor qilish</Button> : null}
	], [addParams])

	return (
		<Page>
			<PageTitle>
				<div className="flex gap-lg align-center">
					<MonthFilter/>
					<Button icon={<Plus/>} onClick={() => navigate(`pay?month=${month.month}`)}>Maosh to‘lash</Button>
				</div>
			</PageTitle>
			<Stats>
				<StatCard label="Hisoblangan maosh" value={big(s?.calculated)} hint={s ? `${s.count} ta xodim` : undefined} hintColor="#64748b"/>
				<StatCard label="Tasdiqlangan" value={big(s?.approved)}
				          hint={s?.pending_count ? `${s.pending_count} ta tasdiqlash kutmoqda` : undefined} hintColor="#b45309"/>
				<StatCard label="To‘langan" value={big(s?.paid)}/>
				<StatCard label="Qoldiq" value={big(s?.left)}/>
			</Stats>
			<Tab fallbackValue="payrolls" tabs={[{value: 'payrolls', label: 'Hisob-kitoblar'}, {value: 'profiles', label: 'Maosh shartlari'},
				{value: 'payments', label: 'To‘lovlar'}]}/>
			{tab === 'payrolls' && (
				<DataTable endpoint={`${API}/payrolls`} params={params} columns={payrollCols} numbered={false}
				           filters={<FilterRow>
					           <div style={{width: '12rem'}}><SearchFilter placeholder="Xodim"/></div>
					           <QuerySelect query="salary_type" width="12rem" options={[{value: '', label: 'Maosh turi: barchasi'}, ...SALARY_TYPES]}/>
					           <QuerySelect query="department" width="12rem" options={[{value: '', label: 'Bo‘lim: barchasi'}, ...DEPARTMENTS]}/>
					           <QuerySelect query="status" width="13rem" options={statusOptions(['calculated', 'pending', 'approved', 'partially_paid', 'paid'])}/>
					           <div className="flex gap-lg" style={{marginLeft: 'auto'}}>
						           <Button theme={BUTTON_THEME.OUTLINE} onClick={calculate}>Maoshni hisoblash</Button>
						           <Button theme={BUTTON_THEME.OUTLINE} onClick={submitAll}>Tasdiqlashga yuborish</Button>
					           </div>
				           </FilterRow>}/>
			)}
			{tab === 'profiles' && (
				<DataTable endpoint={`${API}/salary-profiles`} params={{search}} columns={profileCols}
				           filters={<FilterRow><SearchFilter placeholder="Xodim"/></FilterRow>}/>
			)}
			{tab === 'payments' && (
				<DataTable endpoint={`${API}/salary-payments`} params={{search, kind, ...month}} columns={paymentCols} numbered={false}
				           filters={<FilterRow>
					           <SearchFilter placeholder="ID yoki xodim"/>
					           <QuerySelect query="kind" width="16rem" options={[{value: '', label: 'Turi: barchasi'}, {value: 'final', label: 'Yakuniy maosh'}, {value: 'advance', label: 'Avans'}]}/>
				           </FilterRow>}/>
			)}
			<ProfileModal row={profile} onDone={refresh}/>
			<Modal id="salary-lines" title={payment ? `${payment.number} · ${payment.kind_display} · ${String(payment.period).slice(0, 7)}` : ''}
			       style={{width: '46rem', height: '30rem'}} onClose={() => setPayment(null)}>
				<div className="flex flex-col" style={{...PAGE_FONT, gap: '.25rem', overflowY: 'auto'}}>
					{((payment?.employees ?? []) as Row[]).map((e) => (
						<div key={e.employee} className="flex justify-between"
						     style={{padding: '.7rem 0', borderBottom: '1px solid var(--gray-pale, #e2e8f0)', gap: '1rem'}}>
							<span>{e.employee_name}</span><b><Money v={e.amount}/></b>
						</div>
					))}
					{payment && <div className="flex justify-between" style={{padding: '.7rem 0'}}>
						<span style={{color: '#64748b'}}>Jami · {payment.employees.length} nafar</span><b><Money v={payment.total}/></b>
					</div>}
				</div>
			</Modal>
			<ReasonModal id="reject-payroll" title="Maoshni rad etish" label="Sabab" field="comment" button="Rad etish"
			             url={(t) => `${API}/payrolls/${t}/reject`} onDone={refresh}/>
			<ReasonModal id="cancel-salary" title="Maosh to‘lovini bekor qilish" label="Sabab (teskari operatsiya)" button="Bekor qilish"
			             url={(t) => `${API}/salary-payments/${t}/cancel`} onDone={refresh}/>
		</Page>
	)
}

export default Payroll
