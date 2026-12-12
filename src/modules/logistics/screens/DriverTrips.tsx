import {Loader, PageTitle} from 'components'
import {usePaginatedData, useSearchParams} from 'hooks'
import {useNavigate} from 'react-router-dom'
import DriverNav from '../components/DriverNav'
import {date, PAGE_BODY, ShipmentBadge, TripBadge} from '../helpers'


type Row = Record<string, any>

const CARD = {
	display: 'flex',
	flexDirection: 'column' as const,
	gap: '.5rem',
	width: '100%',
	padding: '1rem 1.25rem',
	background: '#fff',
	border: '1px solid var(--gray-pale)',
	borderRadius: '.75rem',
	font: 'inherit',
	textAlign: 'left' as const,
	cursor: 'pointer'
}
const MUTED = {color: '#64748b', fontSize: '.875rem'}

// The driver's own trips, as cards that work on a phone
const DriverTrips = () => {
	const navigate = useNavigate()
	const {paramsObject: {tab = 'active'}} = useSearchParams()
	const history = tab === 'history'
	const {data, isPending} = usePaginatedData<Row[]>('logistics/driver/trips', {tab, page: 1, page_size: 50})
	const {data: shipmentData, isPending: shipmentsPending} = usePaginatedData<Row[]>('logistics/driver/shipments', {
		tab: history ? 'history' : 'today',
		page: 1,
		page_size: 50,
	})
	const trips: Row[] = (data as Row[]) ?? []
	const directShipments: Row[] = ((shipmentData as Row[]) ?? []).filter(s => !s.trip)
	const loading = isPending || shipmentsPending

	return (
		<div className="flex flex-col flex-1" style={PAGE_BODY}>
			<PageTitle/>
			{loading ? <Loader/> : trips.length === 0 && directShipments.length === 0 ? (
				<div style={{...CARD, cursor: 'default', alignItems: 'center', padding: '3rem 1rem'}}>
					<b>{history ? 'Yakunlangan reyslar yo‘q' : 'Sizga hozircha reys yoki buyurtma biriktirilmagan'}</b>
					<span style={MUTED}>
						{history ? 'Yakunlangan reyslar va jo‘natmalar shu yerda ko‘rinadi.' : 'Logist reys yoki jo‘natma biriktirganda u shu yerda paydo bo‘ladi.'}
					</span>
				</div>
			) : (
				<div className="flex flex-col gap-md">
					{trips.map(trip => (
						<button key={`trip-${trip.id}`} type="button" style={CARD} onClick={() => navigate(`/driver/trips/${trip.id}`)}>
							<div className="flex justify-between align-center gap-md">
								<b style={{fontSize: '1.0625rem'}}>{trip.trip_number}</b>
								<TripBadge status={trip.status}/>
							</div>
							<span style={MUTED}>
								{[date(trip.planned_date), trip.plate_number].filter(Boolean).join(' · ')}
							</span>
							<div className="flex justify-between" style={{fontSize: '.9375rem'}}>
								<span>{trip.stops_count} ta manzil · {trip.total_quantity} dona</span>
								<span style={MUTED}>{trip.delivered_count}/{trip.stops_count} yetkazildi</span>
							</div>
						</button>
					))}
					{directShipments.map(s => (
						<button key={`ship-${s.id}`} type="button" style={CARD} onClick={() => navigate(`/driver/shipments/${s.id}`)}>
							<div className="flex justify-between align-center gap-md">
								<b style={{fontSize: '1.0625rem'}}>{s.shipment_number}</b>
								<ShipmentBadge status={s.status}/>
							</div>
							<span>{s.customer_name || s.client_factory_name || '-'}</span>
							<span style={MUTED}>
								{[date(s.planned_date), s.client_factory_name || s.destination_address].filter(Boolean).join(' · ')}
							</span>
							<div className="flex justify-between" style={{fontSize: '.9375rem'}}>
								<span>{s.quantity ? `${s.quantity} dona` : '-'}</span>
								<span style={MUTED}>{['new', 'packed', 'loading_queue'].includes(s.status) ? 'Qabul qilish kutilmoqda' : s.status_display}</span>
							</div>
						</button>
					))}
				</div>
			)}
			<DriverNav/>
		</div>
	)
}

export default DriverTrips
