import {useSearchParams} from 'hooks'
import {useCallback} from 'react'
import Crud from 'modules/logistics/components/Crud'
import {FilterBar, QuerySelect, SearchFilter} from '../components/Filters'
import {Badge, index, PAGE_BODY, PageHead, UNITS} from '../helpers'

type Row = Record<string, any>

const STATUS = [{value: 'true', label: 'Faol'}, {value: 'false', label: 'Nofaol'}]

const ExpenseTypes = () => {
	const {paramsObject: {search, is_active}} = useSearchParams()
	const columns = useCallback((page: number, size: number) => [
		index(page, size),
		{Header: 'Xarajat turi', accessor: (r: Row) => <b>{r.name}</b>},
		{Header: 'O‘lchov birligi', accessor: (r: Row) => r.unit},
		{Header: 'Izoh', accessor: (r: Row) => r.comment || '-'},
		{Header: 'Xarajatlar', accessor: (r: Row) => r.expenses_count ?? 0},
		{Header: 'Holat', accessor: (r: Row) => r.is_active ? <Badge label="Faol" color="#15803d"/> : <Badge label="Nofaol" color="#6b7280"/>}
	], [])
	return (
		<div className="flex flex-col flex-1" style={PAGE_BODY}>
			<PageHead title="Xarajat turlari" subtitle="Xarajatlarni guruhlash uchun tur yarating va boshqaring. Ishlatilgan turni o‘chirib bo‘lmaydi, uni nofaol qiling."/>
			<FilterBar>
				<SearchFilter placeholder="Xarajat turini qidirish..."/>
				<QuerySelect query="is_active" options={[{value: '', label: 'Holat: Barchasi'}, ...STATUS]}/>
			</FilterBar>
			<Crud
				endpoint="accounting/expense-categories"
				addLabel="Xarajat turi yaratish"
				columns={columns}
				params={{search, is_active}}
				toForm={(r) => ({...r, is_active: r.is_active ? 'true' : 'false'})}
				fields={[
					{name: 'name', label: 'Xarajat turi nomi', required: true, span: 6},
					{name: 'unit', label: 'O‘lchov birligi', type: 'select', options: UNITS, required: true, span: 3},
					{name: 'is_active', label: 'Holat', type: 'select', options: STATUS, span: 3},
					{name: 'comment', label: 'Izoh', span: 12}
				]}
			/>
		</div>
	)
}

export default ExpenseTypes
