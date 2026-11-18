import {Button, Form, Input, Modal, PageTitle} from 'components'
import {BUTTON_THEME, FIELD} from 'constants/fields'
import {Plus} from 'assets/icons'
import {useAdd, useSearchParams} from 'hooks'
import {useQueryClient} from '@tanstack/react-query'
import {useMemo, useState} from 'react'
import {Link} from 'react-router-dom'
import {Column} from 'react-table'
import DataTable from '../components/DataTable'
import {FilterBar, QuerySelect, SearchFilter} from '../components/Filters'
import {AmountsCell, DEBT_STATUSES, Note, PAGE_BODY, PageHead} from '../helpers'

type Row = Record<string, any>

const AddCustomer = () => {
	const {removeParams} = useSearchParams()
	const queryClient = useQueryClient()
	const {mutateAsync, isPending} = useAdd('services/customers')
	const [form, setForm] = useState({company_name: '', fullname: '', phone: '', stir: ''})
	const [errors, setErrors] = useState<Record<string, string>>({})
	const set = (k: string) => (e: {target: {value: string}}) => setForm({...form, [k]: e.target.value})
	const close = () => {
		setForm({company_name: '', fullname: '', phone: '', stir: ''})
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
			queryClient.invalidateQueries({queryKey: ['accounting/leader/customers']})
			close()
		})
	}
	return (
		<Modal title="Mijoz qo‘shish" id="add-customer" onClose={close} style={{width: '48rem', height: '30rem'}}>
			<Form className="grid gap-lg" onSubmit={(e) => {
				e.preventDefault()
				submit()
			}}>
				<div className="span-6"><Input id="company_name" label="Kompaniya *" value={form.company_name} onChange={set('company_name')} error={errors.company_name}/></div>
				<div className="span-6"><Input id="stir" label="STIR" value={form.stir} onChange={set('stir')}/></div>
				<div className="span-6"><Input id="fullname" label="Mas’ul shaxs *" value={form.fullname} onChange={set('fullname')} error={errors.fullname}/></div>
				<div className="span-6"><Input id="phone" label="Telefon *" value={form.phone} onChange={set('phone')} error={errors.phone}/></div>
				<div className="span-12 flex justify-end gap-lg">
					<Button type={FIELD.BUTTON} theme={BUTTON_THEME.OUTLINE} onClick={close}>Bekor qilish</Button>
					<Button type={FIELD.SUBMIT} disabled={isPending}>Saqlash</Button>
				</div>
			</Form>
		</Modal>
	)
}

const LeaderCustomers = () => {
	const {paramsObject: {search, status}, addParams} = useSearchParams()
	const columns = useMemo<Column<Row>[]>(() => [
		{Header: 'Kompaniya', accessor: (r: Row) => <b>{r.company_name}</b>},
		{Header: 'STIR', accessor: (r: Row) => r.stir || '-'},
		{Header: 'Kelishilgan foiz', accessor: (r: Row) => r.rate === null || r.rate === undefined ? <span style={{color: '#94a3b8'}}>belgilanmagan</span> : `${Number(r.rate)}%`},
		{Header: 'Tushum', accessor: (r: Row) => <AmountsCell v={r.income}/>},
		{Header: 'Qarzdorlik', accessor: (r: Row) => <AmountsCell v={r.debt}/>},
		{Header: 'Amal', accessor: (r: Row) => <Link to={`/leader-customers/${r.id}`}>Batafsil</Link>}
	], [])
	return (
		<div className="flex flex-col flex-1" style={PAGE_BODY}>
			<PageTitle title="Mijozlar">
				<Button icon={<Plus/>} onClick={() => addParams({modal: 'add-customer'})}>Mijoz qo‘shish</Button>
			</PageTitle>
			<PageHead title="Mijozlar" subtitle="Kompaniyalar, kelishilgan foizlar va hisob-kitoblar."/>
			<FilterBar>
				<SearchFilter placeholder="Kompaniya yoki STIR bo‘yicha qidirish"/>
				<QuerySelect query="status" options={DEBT_STATUSES}/>
			</FilterBar>
			<DataTable endpoint="accounting/leader/customers" params={{search, status}} columns={columns}
			           title="Kiritilgan kompaniyalar / mijozlar"/>
			<div style={{marginTop: '1rem'}}>
				<Note>Kelishilgan foizni faqat rahbar belgilaydi va faqat rahbar ko‘radi. Mijoz naqd to‘laganda shu foiz chegiriladi, qolgani qarzni yopadi.</Note>
			</div>
			<AddCustomer/>
		</div>
	)
}

export default LeaderCustomers
