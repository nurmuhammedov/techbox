import {Button, DetailButton, Form, Input, Modal, PageTitle} from 'components'
import {BUTTON_THEME, FIELD} from 'constants/fields'
import {Plus} from 'assets/icons'
import {useAdd, useSearchParams} from 'hooks'
import {useQueryClient} from '@tanstack/react-query'
import {useMemo, useState} from 'react'
import {useNavigate} from 'react-router-dom'
import {Column} from 'react-table'
import DataTable from '../components/DataTable'
import {FilterRow, QuerySelect, SearchFilter} from '../components/Filters'
import {AmountsCell, DEBT_STATUSES, refreshKeys, Page} from '../helpers'

type Row = Record<string, any>
const EMPTY = {company_name: '', fullname: '', phone: '', stir: ''}

const AddCustomer = () => {
	const {removeParams} = useSearchParams()
	const queryClient = useQueryClient()
	const {mutateAsync, isPending} = useAdd('services/customers')
	const [form, setForm] = useState(EMPTY)
	const [errors, setErrors] = useState<Record<string, string>>({})
	const set = (k: string) => (e: {target: {value: string}}) => setForm({...form, [k]: e.target.value})
	const close = () => {
		setForm(EMPTY)
		setErrors({})
		removeParams('modal')
	}
	const submit = () => {
		const e: Record<string, string> = {}
		if (!form.company_name.trim()) e.company_name = 'Majburiy maydon'
		if (!form.fullname.trim()) e.fullname = 'Majburiy maydon'
		if (!form.phone.trim()) e.phone = 'Majburiy maydon'
		setErrors(e)
		if (Object.keys(e).length) return
		mutateAsync({...form, stir: form.stir.trim() || null}).then(() => {
			refreshKeys(queryClient, 'accounting/leader')
			close()
		})
	}
	return (
		<Modal title="Mijoz qo‘shish" id="add-customer" onClose={close} style={{width: '50rem', height: '30rem'}}>
			<Form className="grid gap-xl" onSubmit={(e) => {
				e.preventDefault()
				submit()
			}}>
				<div className="span-6"><Input id="company_name" label="Company name" value={form.company_name} onChange={set('company_name')} error={errors.company_name}/></div>
				<div className="span-6"><Input id="stir" label="STIR" value={form.stir} onChange={set('stir')}/></div>
				<div className="span-6"><Input id="fullname" label="Full name" value={form.fullname} onChange={set('fullname')} error={errors.fullname}/></div>
				<div className="span-6"><Input id="phone" label="Phone number" value={form.phone} onChange={set('phone')} error={errors.phone}/></div>
				<div className="span-12 flex justify-end gap-lg">
					<Button type={FIELD.BUTTON} theme={BUTTON_THEME.OUTLINE} onClick={close}>Back</Button>
					<Button type={FIELD.SUBMIT} disabled={isPending}>Save</Button>
				</div>
			</Form>
		</Modal>
	)
}

const LeaderCustomers = () => {
	const navigate = useNavigate()
	const {paramsObject: {search, status}, addParams} = useSearchParams()
	const columns = useMemo<Column<Row>[]>(() => [
		{Header: 'Kompaniya nomi', accessor: (r: Row) => r.company_name},
		{Header: 'STIR', accessor: (r: Row) => r.stir || '-'},
		{Header: 'Kelishilgan foiz', accessor: (r: Row) => r.rate === null || r.rate === undefined ? '-' : `${Number(r.rate)}%`},
		{Header: 'Tushum', accessor: (r: Row) => <AmountsCell v={r.income}/>},
		{Header: 'Qarzdorlik', accessor: (r: Row) => <AmountsCell v={r.debt}/>},
		{Header: 'Amallar', accessor: (r: Row) => <DetailButton onClick={() => navigate(`${r.id}`)}/>}
	], [navigate])
	return (
		<Page>
			<PageTitle>
				<Button icon={<Plus/>} onClick={() => addParams({modal: 'add-customer'})}>Mijoz qo‘shish</Button>
			</PageTitle>
			<DataTable
				endpoint="accounting/leader/customers"
				params={{search, status}}
				columns={columns}
				filters={<FilterRow>
					<SearchFilter placeholder="Kompaniya yoki STIR"/>
					<QuerySelect query="status" options={DEBT_STATUSES}/>
				</FilterRow>}
			/>
			<AddCustomer/>
		</Page>
	)
}

export default LeaderCustomers
