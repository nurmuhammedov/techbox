import {Button, DatePicker, FileUpLoader, Form, Input, NumberFormattedInput, PageTitle, Select} from 'components'
import {BUTTON_THEME, FIELD} from 'constants/fields'
import {useAdd, useData, useDetail, useUpdate} from 'hooks'
import {ISelectOption} from 'interfaces/form.interface'
import {ReactNode, useEffect, useMemo} from 'react'
import {Controller, useForm, useWatch} from 'react-hook-form'
import {useNavigate} from 'react-router-dom'
import {getSelectValue} from 'utilities/common'
import {CARD, isoDate, PAGE_BODY, PageHead} from '../helpers'

type Row = Record<string, any>

export interface IFormField {
	name: string
	label: string
	type?: 'text' | 'number' | 'date' | 'select' | 'file' | 'textarea'
	required?: boolean
	options?: ISelectOption[]
	source?: {endpoint: string, label: (row: Row) => string}
	span?: number
	disabled?: boolean
	placeholder?: string
}

interface IProperties {
	title: string
	subtitle?: string
	endpoint: string
	id?: string | number
	fields: IFormField[] | ((values: Row) => IFormField[])
	defaults: Row
	toForm?: (detail: Row) => Row
	toPayload?: (values: Row) => Row
	aside?: (values: Row) => ReactNode
	submitLabel: string
	back: string
}

const GRID = {display: 'grid', gap: '1rem 1.25rem', gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', alignContent: 'start'}

const SourceSelect = ({field, value, onChange, error}: {field: IFormField, value: unknown, onChange: (v: unknown) => void, error?: string}) => {
	const {data = []} = useData<Row[]>(field.source?.endpoint ?? '', !!field.source)
	const options = useMemo<ISelectOption[]>(
		() => field.options ?? (data as Row[]).map(r => 'value' in r ? {value: r.value, label: r.label} : {value: r.id, label: field.source!.label(r)}),
		[data, field]
	)
	return (
		<Select
			id={field.name}
			label={field.label}
			options={options}
			error={error}
			disabled={field.disabled}
			value={getSelectValue(options, value as string)}
			defaultValue={getSelectValue(options, value as string)}
			handleOnChange={(e) => onChange(e)}
		/>
	)
}

const FormPage = ({title, subtitle, endpoint, id, fields, defaults, toForm, toPayload, aside, submitLabel, back}: IProperties) => {
	const navigate = useNavigate()
	const {mutateAsync: add, isPending: isAdding} = useAdd(endpoint)
	const {mutateAsync: update, isPending: isUpdating} = useUpdate(`${endpoint}/`, id, 'patch')
	const {data: detail} = useDetail<Row>(`${endpoint}/`, id, !!id)
	const {handleSubmit, control, reset, setError, formState: {errors}} = useForm<Row>({defaultValues: defaults})
	const values = useWatch({control}) as Row
	const list = typeof fields === 'function' ? fields(values) : fields

	useEffect(() => {
		if (id && detail) reset({...defaults, ...(toForm ? toForm(detail) : detail)})
	}, [id, detail])

	const onSubmit = (raw: Row) => {
		let missing = false
		list.forEach(f => {
			const v = raw[f.name]
			if (f.required && (v === undefined || v === null || v === '')) {
				setError(f.name, {message: 'Majburiy maydon'})
				missing = true
			}
		})
		if (missing) return
		const cleaned: Row = {}
		list.forEach(f => {
			let v = raw[f.name]
			if (f.disabled) return
			if (f.type === 'date') v = isoDate(v)
			if (f.type === 'file') v = v && typeof v === 'object' ? v.id : v ?? null
			if (v === undefined) return
			if (v === '' && f.type !== 'text' && f.type !== 'textarea') v = null
			cleaned[f.name] = v
		})
		const payload = toPayload ? toPayload(cleaned) : cleaned
		const request = id ? update(payload) : add(payload)
		request.then(() => navigate(back))
	}

	const render = (f: IFormField) => {
		const label = f.required ? `${f.label} *` : f.label
		return (
			<div key={f.name} style={{gridColumn: `span ${f.span ?? 6}`}}>
				<Controller
					name={f.name}
					control={control}
					render={({field: {value, onChange, onBlur, ref}}) => {
						const error = errors?.[f.name]?.message as string | undefined
						if (f.type === 'select') return <SourceSelect field={{...f, label}} value={value} onChange={onChange} error={error}/>
						if (f.type === 'date') {
							return <DatePicker ref={ref} id={f.name} label={label} value={value ?? null} onBlur={onBlur}
							                   onChange={onChange} error={error} disabled={f.disabled}/>
						}
						if (f.type === 'number') {
							return <NumberFormattedInput id={f.name} label={label} value={value ?? ''} onBlur={onBlur}
							                             onChange={onChange} error={error} allowDecimals={true} disabled={f.disabled}
							                             placeholder={f.placeholder}/>
						}
						if (f.type === 'file') {
							return <FileUpLoader id={f.name} ref={ref} url="attachments/create" type="image" label={label}
							                     value={value ?? null} onBlur={onBlur} onChange={onChange} error={error}/>
						}
						return <Input id={f.name} label={label} value={value ?? ''} onBlur={onBlur} onChange={onChange}
						              error={error} disabled={f.disabled} placeholder={f.placeholder}
						              textarea={f.type === 'textarea'}/>
					}}
				/>
			</div>
		)
	}

	const saving = id ? isUpdating : isAdding
	return (
		<div className="flex flex-col flex-1" style={{...PAGE_BODY, overflowY: 'auto'}}>
			<PageTitle title={title}/>
			<PageHead title={title} subtitle={subtitle}/>
			<Form onSubmit={handleSubmit(onSubmit)}>
				<div style={{display: 'grid', gap: '1.25rem', gridTemplateColumns: aside ? 'minmax(0, 2.2fr) minmax(16rem, 1fr)' : '1fr'}}>
					<div style={{...CARD, padding: '1.5rem'}}>
						<div style={GRID}>{list.map(render)}</div>
					</div>
					{aside && <div className="flex flex-col" style={{gap: '1rem'}}>{aside(values)}</div>}
				</div>
				<div className="flex justify-end gap-lg" style={{marginTop: '1.25rem'}}>
					<Button type={FIELD.BUTTON} theme={BUTTON_THEME.OUTLINE} onClick={() => navigate(back)}>Bekor qilish</Button>
					<Button type={FIELD.SUBMIT} disabled={saving}>{submitLabel}</Button>
				</div>
			</Form>
		</div>
	)
}

export default FormPage
