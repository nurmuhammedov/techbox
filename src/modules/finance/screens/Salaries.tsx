import {Button, DeleteButton, DeleteModal, DetailButton, EditButton, PageTitle, Tab} from 'components'
import {Plus} from 'assets/icons'
import {useData, useSearchParams} from 'hooks'
import {useQueryClient} from '@tanstack/react-query'
import {useMemo} from 'react'
import {useNavigate} from 'react-router-dom'
import {Column} from 'react-table'
import DataTable from '../components/DataTable'
import {FilterRow, MonthFilter, QuerySelect, SearchFilter, useMonth} from '../components/Filters'
import {AmountsCell, date, labelOf, PAYMENT_METHODS, refreshKeys, SALARY_TYPES, Stats, StatCard, Money, Page, StatAmount} from '../helpers'

type Row = Record<string, any>

const monthLabel = (v?: string | null) => {
	if (!v) return '-'
	const [y, m] = v.split('-')
	return `${m}.${y}`
}

const Salaries = () => {
	const navigate = useNavigate()
	const {paramsObject: {view = 'employees', search, payment_type, employee}, addParams, removeParams} = useSearchParams()
	const params = {search, payment_type, employee, ...useMonth()}
	const {data: summary} = useData<Row>('accounting/salaries/summary', true, params)
	const queryClient = useQueryClient()

	const employeeCols = useMemo<Column<Row>[]>(() => [
		{Header: 'Xodim', accessor: (r: Row) => r.employee_name},
				{Header: 'Oylik', accessor: (r: Row) => <AmountsCell v={r.by_type.monthly}/>},
		{Header: 'Kunlik', accessor: (r: Row) => <AmountsCell v={r.by_type.daily}/>},
		{Header: 'Avans', accessor: (r: Row) => <AmountsCell v={r.by_type.advance}/>},
		{Header: 'Mukofot', accessor: (r: Row) => <AmountsCell v={r.by_type.bonus}/>},
		{Header: 'Jami to‘langan', accessor: (r: Row) => <AmountsCell v={r.total}/>},
		{Header: 'Oxirgi to‘lov', accessor: (r: Row) => <span style={{whiteSpace: 'nowrap'}}>{date(r.last_payment_date)}</span>},
		{
			Header: 'Amallar', accessor: (r: Row) => (
				<div className="flex items-start gap-lg">
					<DetailButton onClick={() => addParams({view: 'payments', employee: r.employee}, 'page')}/>
					<Button mini onClick={() => navigate(`add?employee=${r.employee}`)}>To‘lash</Button>
				</div>
			)
		}
	], [addParams, navigate])

	const paymentCols = useMemo<Column<Row>[]>(() => [
		{Header: 'Sana', accessor: (r: Row) => <span style={{whiteSpace: 'nowrap'}}>{date(r.date)}</span>},
		{Header: 'Xodim', accessor: (r: Row) => r.employee_name},
		{Header: 'Lavozim', accessor: (r: Row) => r.position_name || '-'},
		{Header: 'Turi', accessor: (r: Row) => labelOf(SALARY_TYPES, r.payment_type)},
		{Header: 'Davr', accessor: (r: Row) => monthLabel(r.period)},
		{Header: 'Summa', accessor: (r: Row) => <Money v={r.amount} c={r.currency}/>},
		{Header: 'To‘lov usuli', accessor: (r: Row) => labelOf(PAYMENT_METHODS, r.payment_method)},
		{Header: 'Hujjat', accessor: (r: Row) => r.document_number || '-'},
		{
			Header: 'Amallar', accessor: (r: Row) => (
				<div className="flex items-start gap-lg">
					<EditButton onClick={() => navigate(`${r.id}/edit`)}/>
					<DeleteButton id={r.id}/>
				</div>
			)
		}
	], [navigate])

	const t = summary?.by_type ?? {}
	return (
		<Page>
			<PageTitle>
				<div className="flex gap-lg align-center">
					<MonthFilter/>
					<Button icon={<Plus/>} onClick={() => navigate(`add${employee ? `?employee=${employee}` : ''}`)}>Maosh to‘lash</Button>
				</div>
			</PageTitle>
			<Stats>
				<StatCard label="Jami to‘langan" value={<StatAmount v={summary?.total}/>}
				          hint={summary ? `${summary.employees_count} ta xodim` : undefined} hintColor="#64748b"/>
				<StatCard label="Oylik" value={<StatAmount v={t.monthly}/>}/>
				<StatCard label="Kunlik" value={<StatAmount v={t.daily}/>}/>
				<StatCard label="Avans" value={<StatAmount v={t.advance}/>}/>
				<StatCard label="Mukofot" value={<StatAmount v={t.bonus}/>}/>
			</Stats>
			<Tab query="view" fallbackValue="employees" tabs={[{value: 'employees', label: 'Xodimlar bo‘yicha'}, {value: 'payments', label: 'To‘lovlar tarixi'}]}/>
			<DataTable
				endpoint={view === 'payments' ? 'accounting/salaries' : 'accounting/salaries/employees'}
				params={params}
				columns={view === 'payments' ? paymentCols : employeeCols}
				filters={<FilterRow>
					<SearchFilter placeholder="Xodim"/>
					<QuerySelect query="payment_type" width="16rem" options={[{value: '', label: 'Turi: barchasi'}, ...SALARY_TYPES]}/>
					{employee && <Button mini onClick={() => removeParams('employee')}>Barcha xodimlar</Button>}
				</FilterRow>}
			/>
			<DeleteModal endpoint="accounting/salaries/" onDelete={() => refreshKeys(queryClient, 'accounting/')}/>
		</Page>
	)
}

export default Salaries
