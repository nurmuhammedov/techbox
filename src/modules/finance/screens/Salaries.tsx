import {Button, DeleteButton, DeleteModal, PageTitle, Tab} from 'components'
import {Plus} from 'assets/icons'
import {useData, useSearchParams} from 'hooks'
import {useQueryClient} from '@tanstack/react-query'
import {useMemo} from 'react'
import {Link} from 'react-router-dom'
import {Column} from 'react-table'
import DataTable from '../components/DataTable'
import {FilterBar, PeriodFilter, QuerySelect, SearchFilter, usePeriod} from '../components/Filters'
import {
	amounts, AmountsCell, cur, date, labelOf, Note, PAGE_BODY, PageHead, PAYMENT_METHODS, refreshKeys, SALARY_TYPES,
	STAT_GRID, StatCard, thisMonth
} from '../helpers'

type Row = Record<string, any>

const monthLabel = (v?: string | null) => v ? new Date(v).toLocaleDateString('uz-UZ', {month: 'long', year: 'numeric'}) : '-'

const Salaries = () => {
	const {paramsObject: {view = 'employees', search, payment_type, employee}, addParams, removeParams} = useSearchParams()
	const period = usePeriod(thisMonth())
	const params = {search, payment_type, employee, ...period}
	const {data: summary} = useData<Row>('accounting/salaries/summary', true, params)
	const queryClient = useQueryClient()

	const employeeCols = useMemo<Column<Row>[]>(() => [
		{Header: 'Xodim', accessor: (r: Row) => <b>{r.employee_name}</b>},
		{Header: 'Lavozim', accessor: (r: Row) => r.position || '-'},
		{Header: 'Oylik', accessor: (r: Row) => <AmountsCell v={r.by_type.monthly}/>},
		{Header: 'Kunlik', accessor: (r: Row) => <AmountsCell v={r.by_type.daily}/>},
		{Header: 'Avans', accessor: (r: Row) => <AmountsCell v={r.by_type.advance}/>},
		{Header: 'Mukofot', accessor: (r: Row) => <AmountsCell v={r.by_type.bonus}/>},
		{Header: 'Jami to‘langan', accessor: (r: Row) => <b><AmountsCell v={r.total}/></b>},
		{Header: 'Oxirgi to‘lov', accessor: (r: Row) => date(r.last_payment_date)},
		{
			Header: 'Amal', accessor: (r: Row) => (
				<div className="flex gap-lg" style={{whiteSpace: 'nowrap'}}>
					<Link to={`/accounting/salaries/add?employee=${r.employee}`}>To‘lash</Link>
					<button type="button" style={{background: 'none', border: 0, color: 'var(--primary, #2563eb)', cursor: 'pointer', font: 'inherit'}}
					        onClick={() => addParams({view: 'payments', employee: r.employee}, 'page')}>Tarix</button>
				</div>
			)
		}
	], [addParams])

	const paymentCols = useMemo<Column<Row>[]>(() => [
		{Header: 'Sana', accessor: (r: Row) => <b>{date(r.date)}</b>},
		{Header: 'Xodim', accessor: (r: Row) => r.employee_name},
		{Header: 'Lavozim', accessor: (r: Row) => r.position_name || '-'},
		{Header: 'Turi', accessor: (r: Row) => labelOf(SALARY_TYPES, r.payment_type)},
		{Header: 'Davr', accessor: (r: Row) => monthLabel(r.period)},
		{Header: 'Summa', accessor: (r: Row) => <span style={{whiteSpace: 'nowrap'}}>{cur(r.amount, r.currency)}</span>},
		{Header: 'To‘lov usuli', accessor: (r: Row) => labelOf(PAYMENT_METHODS, r.payment_method)},
		{Header: 'Hujjat', accessor: (r: Row) => r.document_number || '-'},
		{
			Header: 'Amal', accessor: (r: Row) => (
				<div className="flex gap-lg align-center">
					<Link to={`/accounting/salaries/${r.id}/edit`}>Tahrirlash</Link>
					<DeleteButton id={r.id}/>
				</div>
			)
		}
	], [])

	const t = summary?.by_type ?? {}
	return (
		<div className="flex flex-col flex-1" style={{...PAGE_BODY, overflowY: 'auto'}}>
			<PageTitle title="Maoshlar">
				<Button icon={<Plus/>} navigate={`/accounting/salaries/add${employee ? `?employee=${employee}` : ''}`}>Maosh to‘lash</Button>
			</PageTitle>
			<PageHead title="Maoshlar" subtitle="Xodimlarga berilgan pullar: oylik, kunlik, avans va mukofot."/>
			<FilterBar>
				<Tab query="view" fallbackValue="employees" tabs={[{value: 'employees', label: 'Xodimlar bo‘yicha'}, {value: 'payments', label: 'To‘lovlar tarixi'}]}/>
				<SearchFilter placeholder="Xodim bo‘yicha qidirish"/>
				<PeriodFilter defaultMonth={thisMonth()}/>
				<QuerySelect query="payment_type" width="14rem" options={[{value: '', label: 'Turi: Barchasi'}, ...SALARY_TYPES]}/>
				{employee && <Button onClick={() => removeParams('employee')}>Barcha xodimlar</Button>}
			</FilterBar>
			<div style={{...STAT_GRID, marginBottom: '1rem'}}>
				<StatCard label="Jami to‘langan" value={amounts(summary?.total)} hint={summary ? `${summary.employees_count} ta xodim` : undefined} hintColor="#64748b"/>
				<StatCard label="Oylik" value={amounts(t.monthly)}/>
				<StatCard label="Kunlik" value={amounts(t.daily)}/>
				<StatCard label="Avans" value={amounts(t.advance)}/>
				<StatCard label="Mukofot" value={amounts(t.bonus)}/>
			</div>
			{view === 'payments'
				? <DataTable endpoint="accounting/salaries" params={params} columns={paymentCols} title="To‘lovlar tarixi"/>
				: <DataTable endpoint="accounting/salaries/employees" params={params} columns={employeeCols} title="Xodimlar bo‘yicha to‘lovlar"/>}
			<div style={{marginTop: '1rem'}}>
				<Note>Hozircha xodimlarga stavka yoki KPI belgilanmaydi: bu yerda faqat berilgan pul qayd etiladi. Har bir to‘lovda xodimning o‘sha paytdagi lavozimi saqlanadi.</Note>
			</div>
			<DeleteModal endpoint="accounting/salaries/" onDelete={() => refreshKeys(queryClient, 'accounting/')}/>
		</div>
	)
}

export default Salaries
