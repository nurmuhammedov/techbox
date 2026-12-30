import {useMemo} from 'react'
import {Navigate, RouteObject, useRoutes} from 'react-router-dom'
import {useAppContext} from 'hooks'
import {ROLE_LIST} from 'constants/roles'
import {Layout} from 'components'
import {routeByRole} from 'utilities/authentication'
import {
	AddEmployee,
	EmployeesTable,
	Login,
	MaterialsTable,
	AddProduct,
	ProductsTable,
	WarehouseManTable,
	WarehouseOrder,
	FormatsTable,
	RolesTable,
	WarehouseTable,
	ClientsTable,
	AddClient,
	OrdersTable,
	AddOrder,
	ColorOrdersTable,
	AddColorOrder,
	DirectorOrdersTable,
	AddDirectorOrder,
	OperatorOrdersTable,
	EditOperatorOrder,
	OperatorsTable,
	ClientAndOrderAdd,
	FlexTable,
	FlexOrderForm,
	Process,
	WarehouseDetail,
	SemiFinishedDetail,
	FinishedDetail,
	CompanyOperations,
	PalletLeaderTable,
	OperatorPalletsTable,
	PalletForm,
	PalletDetail,
	UpdateDirectorOrder,
	CommunalsTable,
	AddUnit,
	AddTariff,
	AddReport,
	ChemicalTypesTable,
	ChemicalsTable,
	AddChemicals as AddChemical,
	GlueTable,
	AddGlue,
	CorrugationForm, AddCommunal,
	LaborProtectionTable,
	EventsTable,
	AccidentsTable,
	ParticipationTable,
	LogisticsFleet,
	ShipmentsTable,
	AddShipment,
	ShipmentDetail,
	AddTrip,
	TripDetail,
	AccountingPage,
	AccDashboard, AccAccounts, AccReceipts, AccReceiptForm, AccExpenses, AccExpenseForm, AccPayroll, AccPayrollDetail,
	AccSalaryPay, AccDebts, AccStatement, AccSettings, AccPenalties, AccPenaltyForm, AccPenaltyDetail, AccExpeditor, AccPurchaseReport, AccSellers, AccSellerProfile, AccCosts,
	DriverTrips,
	DriverTrip,
	DriverShipment,
	DriverStop,
	DriverHome,
	DriverIncident,
	DriverExpenses,
	DriverExpenseAdd
} from 'modules'




const useAppRoutes = () => {
	const {user} = useAppContext()
	const userCategories = useMemo(() => {
		return user?.categories || []
	}, [user])

	const employeeRoutes: (RouteObject & { id: string })[] = [
		{
			id: 'human_resources',
			path: 'employees',
			children: [
				{
					index: true,
					element: <EmployeesTable />
				},
				{
					path: 'add',
					element: <AddEmployee />
				},
				{
					path: 'edit/:id',
					element: <AddEmployee edit={true} />
				}
			]
		},
		{
			id: 'role',
			path: 'roles',
			children: [
				{
					index: true,
					element: <RolesTable />
				}
			]
		},
		{
			id: 'permissions',
			path: 'permissions',
			children: [
				{
					index: true,
					element: <EmployeesTable />
				}
			]
		},
		{
			id: 'chemical_types',
			path: 'chemical-types',
			children: [
				{
					index: true,
					element: <ChemicalTypesTable />
				}
			]
		},
		{
			id: 'material_type',
			path: 'materials',
			children: [
				{
					index: true,
					element: <MaterialsTable />
				}
			]
		},
		{
			id: 'format',
			path: 'formats',
			children: [
				{
					index: true,
					element: <FormatsTable />
				}
			]
		},
		{
			id: 'storekeeper',
			path: 'warehouses',
			children: [
				{
					index: true,
					element: <WarehouseTable />
				},
				{
					path: 'warehouse-detail/:id',
					element: <WarehouseDetail />
				},
				{
					path: 'semi-finished-detail/:id',
					element: <SemiFinishedDetail />
				},
				{
					path: 'finished-detail/:id',
					element: <FinishedDetail />
				}
			]
		},
		{
			id: 'products',
			path: 'products',
			children: [
				{
					index: true,
					element: <ProductsTable />
				},
				{
					path: 'add',
					element: <AddProduct />
				},
				{
					path: 'edit/:id',
					element: <AddProduct edit={true} />
				}
			]
		},
		{
			id: 'chemicals',
			path: 'chemicals',
			children: [
				{
					index: true,
					element: <ChemicalsTable />
				},
				{
					path: 'add',
					element: <AddChemical />
				},
				{
					path: 'edit/:id',
					element: <AddChemical edit={true} />
				}
			]
		},
		{
			id: 'glue',
			path: 'glue',
			children: [
				{
					index: true,
					element: <GlueTable />
				},
				{
					path: 'add',
					element: <AddGlue />
				},
				{
					path: 'edit/:id',
					element: <AddGlue edit={true} />
				}
			]
		},
		{
			id: 'leader',
			path: 'director-orders',
			children: [
				{
					index: true,
					element: <DirectorOrdersTable leader={true}/>
				},
				{
					path: 'add',
					element: <AddDirectorOrder />
				},
				{
					path: 'process/:id',
					element: <Process />
				}
			]
		},
		{
			id: 'operator',
			path: 'operator-orders',
			children: [
				{
					index: true,
					element: <OperatorOrdersTable />
				},
				{
					path: 'add',
					element: <EditOperatorOrder />
				},
				{
					path: 'detail/:id',
					element: <EditOperatorOrder retrieve={true} />
				},
				{
					path: 'process/:id',
					element: <Process update={true} />
				},
				{
					path: 'edit-group/:id',
					element: <UpdateDirectorOrder />
				}
			]
		},
		{
			id: 'company_operations',
			path: 'company-operations',
			children: [
				{
					index: true,
					element: <CompanyOperations />
				},
				{
					path: 'add',
					element: <AddDirectorOrder />
				},
				{
					path: 'process/:id',
					element: <Process update={true} />
				}
			]
		},
		{
			id: 'operator_gofra',
			path: 'corrugation-orders',
			children: [
				{
					index: true,
					element: <OperatorsTable type="gofra" />
				},
				{
					path: 'edit/:id',
					element: <CorrugationForm />
				},
				{
					path: 'detail/:id',
					element: <CorrugationForm retrieve={true} />
				},
				{
					path: 'pallet-detail/:id',
					element: <PalletDetail />
				}
			]
		},
		{
			id: 'operator_fleksa',
			path: 'flex-orders',
			children: [
				{
					index: true,
					element: <FlexTable type="fleksa" />
				},
				{
					path: 'edit/:id',
					element: <FlexOrderForm />
				},
				{
					path: 'detail/:id',
					element: <FlexOrderForm retrieve={true} />
				}
			]
		},
		{
			id: 'operator_tikish',
			path: 'sewing-orders',
			children: [
				{
					index: true,
					element: <FlexTable type="tikish" />
				},
				{
					path: 'edit/:id',
					element: <FlexOrderForm type="sewing" />
				},
				{
					path: 'detail/:id',
					element: <FlexOrderForm retrieve={true} type="sewing" />
				}
			]
		},
		{
			id: 'operator_yelimlash',
			path: 'gluing-orders',
			children: [
				{
					index: true,
					element: <FlexTable type="yelimlash" />
				},
				{
					path: 'edit/:id',
					element: <FlexOrderForm type="gluing" />
				},
				{
					path: 'detail/:id',
					element: <FlexOrderForm retrieve={true} type="gluing" />
				}
			]
		},
		{
			id: 'pallet_leader',
			path: 'pallet-leader',
			children: [
				{
					index: true,
					element: <PalletLeaderTable />
				},
				{
					path: 'detail/:id',
					element: <PalletDetail />
				}
			]
		},
		{
			id: 'pallet_flex',
			path: 'pallet-flex',
			children: [
				{
					index: true,
					element: <OperatorPalletsTable type="flex" />
				},
				{
					path: 'edit/:id',
					element: <PalletForm type="flex" />
				},
				{
					path: 'detail/:id',
					element: <PalletForm retrieve={true} type="flex" />
				}
			]
		},
		{
			id: 'pallet_glue',
			path: 'pallet-glue',
			children: [
				{
					index: true,
					element: <OperatorPalletsTable type="glue" />
				},
				{
					path: 'edit/:id',
					element: <PalletForm type="glue" />
				},
				{
					path: 'detail/:id',
					element: <PalletForm retrieve={true} type="glue" />
				}
			]
		},
		{
			id: 'pallet_bet',
			path: 'pallet-bet',
			children: [
				{
					index: true,
					element: <OperatorPalletsTable type="bet" />
				},
				{
					path: 'edit/:id',
					element: <PalletForm type="bet" />
				},
				{
					path: 'detail/:id',
					element: <PalletForm retrieve={true} type="bet" />
				}
			]
		},
		{
			id: 'customers',
			path: 'clients',
			children: [
				{
					index: true,
					element: <ClientsTable />
				},
				{
					path: 'add',
					element: <AddClient />
				},
				{
					path: 'edit/:id',
					element: <AddClient edit={true} />
				}
			]
		},
		{
			id: 'orders',
			path: 'orders',
			children: [
				{
					index: true,
					element: <ClientsTable order={true} />
				},
				{
					path: 'add',
					element: <ClientAndOrderAdd />
				},
				{
					path: ':id',
					children: [
						{
							index: true,
							element: <OrdersTable />
						},
						{
							path: 'add',
							element: <AddOrder />
						},
						{
							path: 'edit/:orderId',
							element: <AddOrder edit={true} />
						}
					]
				}
			]
		},
		// open to sellers and to the leader: a route is matched by one category, hence two entries
		...['orders', 'leader'].map(id => ({
			id,
			path: 'color-orders',
			children: [
				{index: true, element: <ColorOrdersTable />},
				{path: 'add', element: <AddColorOrder />}
			]
		})),
		{
			id: 'materials',
			path: 'warehouses-man',
			children: [
				{
					index: true,
					element: <WarehouseManTable />
				},
				{
					path: 'add',
					element: <WarehouseOrder />
				},
				{
					path: 'edit/:orderId',
					element: <WarehouseOrder edit={true} />
				}
			]
		},
		{
			id: 'shipments',
			path: 'shipments',
			children: [
				{index: true, element: <ShipmentsTable />},
				{path: 'add', element: <AddShipment />},
				{path: 'trips/add', element: <AddTrip />},
				{path: 'trips/:id', element: <TripDetail />},
				{path: ':id', element: <ShipmentDetail />}
			]
		},
		{
			id: 'logistics',
			path: 'logistics',
			element: <LogisticsFleet />
		},
		{
			id: 'driver',
			path: 'driver',
			children: [
				{index: true, element: <DriverHome />},
				{path: 'trips', element: <DriverTrips />},
				{path: 'trips/:id', element: <DriverTrip />},
				{path: 'shipments/:id', element: <DriverShipment />},
				{path: 'trips/:id/stops/:stopId', element: <DriverStop />},
				{path: 'expenses', element: <DriverExpenses />},
				{path: 'expenses/add', element: <DriverExpenseAdd />},
				{path: 'incident', element: <DriverIncident />}
			]
		},
		{
			id: 'accounting',
			path: 'accounting',
			element: <AccountingPage />
		},
		{
			// Buxgalteriya (ACC) — Figma version-2
			id: 'accounting',
			path: 'acc',
			children: [
				{index: true, element: <Navigate to="overview" replace/>},
				{path: 'overview', element: <AccDashboard/>},
				{path: 'money/receipts', element: <AccReceipts/>},
				{path: 'money/receipts/add', element: <AccReceiptForm/>},
				{path: 'money/receipts/:id/edit', element: <AccReceiptForm/>},
				{path: 'money/expenses', element: <AccExpenses/>},
				{path: 'money/expenses/add', element: <AccExpenseForm/>},
				{path: 'money/expenses/:id/edit', element: <AccExpenseForm/>},
				{path: 'money/accounts', element: <AccAccounts/>},
				{path: 'staff/payroll', element: <AccPayroll/>},
				{path: 'staff/payroll/pay', element: <AccSalaryPay/>},
				{path: 'staff/payroll/:id', element: <AccPayrollDetail/>},
				{path: 'staff/penalties', element: <AccPenalties/>},
				{path: 'staff/penalties/add', element: <AccPenaltyForm/>},
				{path: 'staff/penalties/:id', element: <AccPenaltyDetail/>},
				{path: 'staff/penalties/:id/edit', element: <AccPenaltyForm/>},
				{path: 'staff/expeditor', element: <AccExpeditor/>},
				{path: 'staff/expeditor/:id/report', element: <AccPurchaseReport/>},
				{path: 'settle/debts', element: <AccDebts/>},
				{path: 'settle/debts/:id', element: <AccStatement/>},
				{path: 'settle/sellers', element: <AccSellers/>},
				{path: 'settle/sellers/:id', element: <AccSellerProfile/>},
				{path: 'settle/costs', element: <AccCosts/>},
				{path: 'settings', element: <AccSettings/>}
			]
		},
		{
			id: 'communal',
			path: 'communals',
			children: [
				{
					index: true,
					element: <CommunalsTable />
				},
				{
					path: 'add',
					element: <AddCommunal />
				},
				{
					path: 'edit/:id',
					element: <AddCommunal edit={true} />
				},
				{
					path: 'add-unit',
					element: <AddUnit />
				},
				{
					path: 'edit-unit/:id',
					element: <AddUnit edit={true} />
				},
				{
					path: 'add-tariff',
					element: <AddTariff />
				},
				{
					path: 'edit-tariff/:id',
					element: <AddTariff edit={true} />
				},
				{
					path: 'add-report',
					element: <AddReport />
				},
				{
					path: 'edit-report/:id',
					element: <AddReport edit={true} />
				}
			]
		}
	]

	const filteredEmployeeRoutes = employeeRoutes.filter(route => userCategories.includes(route?.id as string))

	// Start sahifa sidebar'dagi birinchi band bilan bir xil; menyusi yo'q kategoriyada birinchi ruxsat etilgan sahifa
	let url = routeByRole(user?.role, user?.categories)
	if (url === '/login' && user?.role === ROLE_LIST.EMPLOYEE && filteredEmployeeRoutes?.length) {
		url = '/' + filteredEmployeeRoutes[0].path
	}

	const commonChildren: RouteObject[] = [
		{
			index: true,
			element: <Navigate to={url} replace />
		},
		...filteredEmployeeRoutes,
		{
			path: '*',
			element: <Navigate to={url} replace />
		}
	]

	const adminChildren: RouteObject[] = [
		{
			index: true,
			element: <Navigate to={url} replace />
		},
		...employeeRoutes,
		{
			path: '*',
			element: <Navigate to={url} replace />
		}
	]

	const headDepartmentChildren: RouteObject[] = [
		{
			index: true,
			element: <Navigate to={url} replace />
		},
		{
			path: 'employees',
			children: [
				{
					index: true,
					element: <EmployeesTable />
				},
				{
					path: 'add',
					element: <AddEmployee />
				},
				{
					path: 'edit/:id',
					element: <AddEmployee edit={true} />
				}
			]
		},
		{
			path: 'labor-protection',
			element: <LaborProtectionTable />
		},
		{
			path: 'events',
			element: <EventsTable />
		},
		{
			path: 'accidents',
			element: <AccidentsTable />
		},
		{
			path: 'participation',
			element: <ParticipationTable />
		},
		{
			path: '*',
			element: <Navigate to={url} replace />
		}
	]

	const routes = {
		[ROLE_LIST.ADMIN]: [
			{
				path: '/',
				element: user?.role ? <Layout /> : <Login />,
				children: adminChildren
			}
		],
		[ROLE_LIST.EMPLOYEE]: [
			{
				path: '/',
				element: user?.role ? <Layout /> : <Login />,
				children: commonChildren
			}
		],
		[ROLE_LIST.HEAD_DEPARTMENT]: [
			{
				path: '/',
				element: user?.role ? <Layout /> : <Login />,
				children: headDepartmentChildren
			}
		],
		default: [
			{
				path: '/login',
				element: <Login />
			},
			{
				path: '*',
				element: <Navigate to="/login" replace />
			}
		]
	}

	return useRoutes(routes[user?.role as keyof typeof routes] || routes.default)
}

export default useAppRoutes