import {Card, Pagination, ReactTable} from 'components'
import {usePaginatedData, usePagination} from 'hooks'
import {ReactNode, useMemo} from 'react'
import {Column} from 'react-table'
import {index} from '../helpers'

type Row = Record<string, any>

// A paginated list with a card title and a footnote, as in the design
const DataTable = ({endpoint, params, columns, title, footer, numbered = false}: {
	endpoint: string,
	params?: Record<string, unknown>,
	columns: Column<Row>[],
	title?: ReactNode,
	footer?: ReactNode,
	numbered?: boolean
}) => {
	const {page, pageSize} = usePagination()
	const {data, totalPages, isPending} = usePaginatedData<Row[]>(endpoint, {page, page_size: pageSize, ...params})
	const cols = useMemo(() => numbered ? [index(page, pageSize), ...columns] : columns, [numbered, page, pageSize, columns])
	return (
		<>
			<Card>
				{title && <div style={{padding: '1rem 1.25rem 0', fontWeight: 600, color: '#1e293b'}}>{title}</div>}
				<ReactTable columns={cols} data={data} isLoading={isPending}/>
				{footer && <div style={{padding: '.6rem 1.25rem', color: '#94a3b8', fontSize: '.8125rem'}}>{footer}</div>}
			</Card>
			<Pagination totalPages={totalPages}/>
		</>
	)
}

export default DataTable
