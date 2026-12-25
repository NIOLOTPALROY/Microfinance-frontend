import { useState, type FormEvent, type ReactNode } from 'react'
import { ArrowLeft, BriefcaseBusiness, Landmark, LockKeyhole, MapPin, Save, Search, UserRound, type LucideIcon } from 'lucide-react'
import EmployeePasswordField from './EmployeePasswordField'
import type { MemberBranch } from '../../members/services/memberService'
import { allEmployeePermissions, employeePermissionGroups } from '../data/employeePermissionGroups'
import type { EmployeeRecord, EmployeeWriteInput } from '../types'
import { notifyError, notifySuccess } from '../../../services/notifications'

type Props = {
  branches: MemberBranch[]
  branchError: string
  branchesLoading: boolean
  onBack: () => void
  initialEmployee?: EmployeeRecord
  canChangeStatus?: boolean
  onSave: (input: EmployeeWriteInput) => Promise<EmployeeRecord>
}

const genderChoices = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
] as const

function FormSection({ title, icon: Icon, children }: { title: string; icon: LucideIcon; children: ReactNode }) {
  return <section className="hr-form-section"><h2><Icon size={17} />{title}</h2><div className="hr-form-grid">{children}</div></section>
}

function value(formData: FormData, key: string) {
  const fieldValue = formData.get(key)
  return typeof fieldValue === 'string' ? fieldValue.trim() : ''
}

export default function AddEmployeePage({
  branches,
  branchError,
  branchesLoading,
  onBack,
  initialEmployee,
  canChangeStatus,
  onSave,
}: Props) {
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [permissionQuery, setPermissionQuery] = useState('')
  const query = permissionQuery.toLowerCase().trim()
  const modules = employeePermissionGroups.filter(group =>
    group.label.toLowerCase().includes(query) ||
    group.permissions.some(permission => permission.label.toLowerCase().includes(query)),
  )
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>(
    () => initialEmployee?.permissions?.slice() ?? ['members.read'],
  )
  const existingGender = initialEmployee?.gender.trim() ?? ''
  const normalizedGender = existingGender.toLowerCase()
  const selectedGender = genderChoices.some(choice => choice.value === normalizedGender)
    ? normalizedGender
    : existingGender
  const hasLegacyGender = selectedGender !== ''
    && !genderChoices.some(choice => choice.value === selectedGender)
  const allPermissionsSelected = selectedPermissions.length === allEmployeePermissions.length

  function updatePermissions(values: readonly string[], enabled: boolean) {
    setSelectedPermissions(current => {
      const next = new Set(current)
      for (const permission of values) {
        if (enabled) next.add(permission)
        else next.delete(permission)
      }
      return allEmployeePermissions.filter(permission => next.has(permission))
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSaving(true)

    const formData = new FormData(event.currentTarget)
    const statusValue = value(formData, 'status')
    const status: 'active' | 'inactive' = statusValue === 'inactive' ? 'inactive' : 'active'
    const input: EmployeeWriteInput = {
      firstName: value(formData, 'firstName'),
      lastName: value(formData, 'lastName'),
      email: value(formData, 'email'),
      password: String(formData.get('password') ?? '') || undefined,
      mobileNumber: value(formData, 'mobileNumber'),
      branchId: value(formData, 'branchId'),
      joiningDate: value(formData, 'joiningDate'),
      department: value(formData, 'department'),
      designation: value(formData, 'designation'),
      dateOfBirth: value(formData, 'dateOfBirth'),
      gender: value(formData, 'gender'),
      emergencyContact: initialEmployee?.emergencyContact ?? '',
      presentAddress: value(formData, 'presentAddress'),
      permanentAddress: value(formData, 'permanentAddress'),
      state: value(formData, 'state'),
      district: value(formData, 'district'),
      pinCode: value(formData, 'pinCode'),
      reportingManager: value(formData, 'reportingManager'),
      employmentType: value(formData, 'employmentType'),
      probationPeriod: value(formData, 'probationPeriod'),
      bankName: value(formData, 'bankName'),
      bankBranchName: value(formData, 'bankBranchName'),
      bankAccountHolderName: value(formData, 'bankAccountHolderName'),
      bankAccountNumber: value(formData, 'bankAccountNumber'),
      bankAccountType: value(formData, 'bankAccountType'),
      bankIfscCode: value(formData, 'bankIfscCode').toUpperCase(),
      permissions: selectedPermissions,
      ...(initialEmployee && canChangeStatus && initialEmployee.status !== status
        ? { status }
        : {}),
    }

    try {
      await onSave(input)
      notifySuccess(initialEmployee ? 'Employee details updated.' : 'Employee registered successfully.')
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : 'Could not save this employee.'
      setError(message)
      notifyError(message)
      setSaving(false)
    }
  }

  return (
    <main className="hr-page">
      <header className="hr-page-header">
        <div>
          <p>{initialEmployee?.employeeId ?? 'PEOPLE OPERATIONS'}</p>
          <h1>{initialEmployee ? 'Edit Employee' : 'Add Employee'}</h1>
          <span>{initialEmployee ? 'Update personal details, job information and access.' : 'Create a profile and login. An employee ID will be assigned when you save.'}</span>
        </div>
        <button type="button" className="hr-hero-action" onClick={onBack}><ArrowLeft size={15} /> {initialEmployee ? 'Employee profile' : 'All employees'}</button>
      </header>
      {branchError && <div className="hr-form-error" role="alert">{branchError}</div>}
      {error && <div className="hr-form-error" role="alert">{error}</div>}

      <form className="hr-employee-form" onSubmit={handleSubmit}>
        <FormSection icon={UserRound} title="Personal information">
          <label>First name<input name="firstName" defaultValue={initialEmployee?.firstName ?? ''} required autoComplete="given-name" maxLength={100} /></label>
          <label>Last name<input name="lastName" defaultValue={initialEmployee?.lastName ?? ''} required autoComplete="family-name" maxLength={100} /></label>
          <label>Date of birth<input name="dateOfBirth" type="date" defaultValue={initialEmployee?.dateOfBirth ?? ''} /></label>
          <label>Gender<select name="gender" defaultValue={selectedGender}>
            <option value="">Select gender</option>
            {genderChoices.map(choice => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
            {hasLegacyGender && <option value={selectedGender}>{selectedGender} (current value)</option>}
          </select></label>
          <label>Mobile number<input name="mobileNumber" type="tel" defaultValue={initialEmployee?.mobileNumber ?? ''} required autoComplete="tel" maxLength={20} /></label>
          <label>Email<input name="email" type="email" defaultValue={initialEmployee?.email ?? ''} required autoComplete="email" maxLength={255} /></label>
          <EmployeePasswordField initial={!initialEmployee} optional={Boolean(initialEmployee)} />
        </FormSection>

        <FormSection icon={BriefcaseBusiness} title="Employment information">
          <label>Employee ID<input value={initialEmployee?.employeeId ?? 'Assigned after saving'} readOnly /></label>
          <label>Joining date<input name="joiningDate" type="date" defaultValue={initialEmployee?.joiningDate ?? ''} required /></label>
          <label>Department<input name="department" defaultValue={initialEmployee?.department ?? ''} required maxLength={100} /></label>
          <label>Designation<input name="designation" defaultValue={initialEmployee?.designation ?? ''} required maxLength={100} /></label>
          <label>Branch<select name="branchId" defaultValue={initialEmployee?.branchId ?? ''} required>
            <option value="" disabled>{branchesLoading ? 'Loading branches…' : 'Select a branch'}</option>
            {branches.filter(branch => branch.is_active).map(branch => <option value={branch.id} key={branch.id}>{branch.name}</option>)}
          </select></label>
          <label>Reporting manager<input name="reportingManager" defaultValue={initialEmployee?.reportingManager ?? ''} maxLength={255} /></label>
          <label>Employment type<select name="employmentType" defaultValue={initialEmployee?.employmentType || 'Full-time'} required>
            <option>Full-time</option><option>Part-time</option><option>Contract</option><option>Temporary</option>
          </select></label>
          <label>Probation period<input name="probationPeriod" defaultValue={initialEmployee?.probationPeriod ?? ''} maxLength={100} /></label>
          {initialEmployee && canChangeStatus && <label>Account status<select name="status" defaultValue={initialEmployee.status}>
            <option value="active">Active</option><option value="inactive">Inactive</option>
          </select></label>}
        </FormSection>

        <FormSection icon={MapPin} title="Address information">
          <label className="hr-field-wide">Present address<textarea name="presentAddress" rows={2} defaultValue={initialEmployee?.presentAddress ?? ''} maxLength={5000} /></label>
          <label className="hr-field-wide">Permanent address<textarea name="permanentAddress" rows={2} defaultValue={initialEmployee?.permanentAddress ?? ''} maxLength={5000} /></label>
          <label>State<input name="state" defaultValue={initialEmployee?.state ?? ''} maxLength={150} /></label>
          <label>District<input name="district" defaultValue={initialEmployee?.district ?? ''} maxLength={150} /></label>
          <label>PIN code<input name="pinCode" inputMode="numeric" defaultValue={initialEmployee?.pinCode ?? ''} maxLength={20} /></label>
        </FormSection>

        <FormSection icon={Landmark} title="Bank details">
          <label>Bank name<input name="bankName" defaultValue={initialEmployee?.bankName ?? ''} maxLength={150} autoComplete="off" /></label>
          <label>Bank branch<input name="bankBranchName" defaultValue={initialEmployee?.bankBranchName ?? ''} maxLength={150} autoComplete="off" /></label>
          <label>Account holder name<input name="bankAccountHolderName" defaultValue={initialEmployee?.bankAccountHolderName ?? ''} maxLength={255} autoComplete="off" /></label>
          <label>Account number<input name="bankAccountNumber" type="text" inputMode="numeric" defaultValue={initialEmployee?.bankAccountNumber ?? ''} maxLength={34} autoComplete="off" /></label>
          <label>Account type<select name="bankAccountType" defaultValue={initialEmployee?.bankAccountType ?? ''}>
            <option value="">Select account type</option><option>Savings</option><option>Current</option><option>Salary</option><option>Other</option>
          </select></label>
          <label>IFSC code<input name="bankIfscCode" defaultValue={initialEmployee?.bankIfscCode ?? ''} maxLength={11} pattern="[A-Za-z]{4}0[A-Za-z0-9]{6}" title="Enter a valid 11-character IFSC code." autoComplete="off" /></label>
        </FormSection>

        {!branchesLoading && !branchError && branches.length === 0 && (
          <div className="hr-form-error" role="alert">No active branches are available. Create or activate a branch before assigning an employee.</div>
        )}

        <section className="hr-form-section hr-permissions-section">
          <h2><LockKeyhole size={16} /> Access permissions</h2>
          <p>Expand a module to choose individual permissions. Use its checkbox to select the whole module.</p>
          <div className="hr-permission-toolbar">
            <label className="hr-permission-select-all">
              <input
                type="checkbox"
                checked={allPermissionsSelected}
                onChange={event => updatePermissions(allEmployeePermissions, event.target.checked)}
              />
              <span><strong>Select all permissions</strong><small>Grant or remove every listed permission at once.</small></span>
            </label>
            <span className="hr-permission-count">{selectedPermissions.length} of {allEmployeePermissions.length} selected</span>
          </div>
          <label className="hr-search hr-permission-search">
            <Search size={16} /><input type="search" placeholder="Find a module or permission" aria-label="Find a module or permission" value={permissionQuery} onChange={event => setPermissionQuery(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') event.preventDefault() }} />
          </label>
          {!modules.length && <p role="status">No matching modules.</p>}
          <div className="hr-permission-modules">
            {modules.map(group => {
              const permissionValues = group.permissions.map(permission => permission.value)
              const selectedCount = permissionValues.filter(permission => selectedPermissions.includes(permission)).length
              const groupSelected = selectedCount === permissionValues.length
              const groupPartial = selectedCount > 0 && !groupSelected

              return (
                <details className="hr-permission-module" key={group.label} open={Boolean(query) || undefined} aria-label={`${group.label} permissions`}>
                  <summary className="hr-permission-module__heading">
                    <input
                      type="checkbox"
                      checked={groupSelected}
                      ref={element => {
                        if (element) element.indeterminate = groupPartial
                      }}
                      aria-label={`Select all ${group.label} permissions`}
                      onChange={event => updatePermissions(permissionValues, event.target.checked)}
                    />
                    <span>{group.label}</span>
                    <small>{selectedCount}/{permissionValues.length}</small>
                  </summary>
                  <div className="hr-permission-module__items">
                    {group.permissions.map(permission => (
                      <label key={permission.value}>
                        <input
                          type="checkbox"
                          checked={selectedPermissions.includes(permission.value)}
                          onChange={event => updatePermissions([permission.value], event.target.checked)}
                        />
                        <span>{permission.label}</span>
                      </label>
                    ))}
                  </div>
                </details>
              )
            })}
          </div>
        </section>

        <footer className="hr-form-actions">
          <button type="button" className="hr-secondary-button" onClick={onBack} disabled={saving}>Cancel</button>
          <button type="submit" className="hr-primary-button" disabled={saving || branchesLoading || Boolean(branchError) || branches.filter(branch => branch.is_active).length === 0}>
            <Save size={15} /> {saving ? 'Saving…' : initialEmployee ? 'Save Changes' : 'Create Employee'}
          </button>
        </footer>
      </form>
    </main>
  )
}
