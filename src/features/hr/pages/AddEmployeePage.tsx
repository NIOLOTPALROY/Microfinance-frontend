import { useState, type FormEvent, type ReactNode } from 'react'
import { ArrowLeft, Info, LockKeyhole, Save, UserPlus } from 'lucide-react'
import type { MemberBranch } from '../../members/services/memberService'
import type { EmployeeRecord, EmployeeWriteInput } from '../types'

type Props = {
  branches: MemberBranch[]
  branchError: string
  branchesLoading: boolean
  onBack: () => void
  initialEmployee?: EmployeeRecord
  onSave: (input: EmployeeWriteInput) => Promise<EmployeeRecord>
}

const permissionChoices = [
  { value: 'members.read', label: 'View members' },
  { value: 'members.create', label: 'Create members' },
  { value: 'members.update', label: 'Update member profiles' },
  { value: 'members.deactivate', label: 'Deactivate members' },
  { value: 'member_files.upload', label: 'Upload member files' },
  { value: 'member_files.download', label: 'Download member files' },
  { value: 'member_assessment.credit_check', label: 'Run credit checks' },
  { value: 'personal_loans.read', label: 'View personal loans' },
  { value: 'personal_loans.create', label: 'Create personal loans' },
  { value: 'personal_loans.update', label: 'Update personal loans' },
  { value: 'personal_loans.verify', label: 'Verify personal loans' },
  { value: 'personal_loans.approve', label: 'Approve personal loans' },
] as const

function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="hr-form-section"><h2>{title}</h2><div className="hr-form-grid">{children}</div></section>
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
  onSave,
}: Props) {
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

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
      password: value(formData, 'password') || undefined,
      mobileNumber: value(formData, 'mobileNumber'),
      branchId: value(formData, 'branchId'),
      joiningDate: value(formData, 'joiningDate'),
      department: value(formData, 'department'),
      designation: value(formData, 'designation'),
      dateOfBirth: value(formData, 'dateOfBirth'),
      gender: value(formData, 'gender'),
      emergencyContact: value(formData, 'emergencyContact'),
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
      permissions: formData.getAll('permissions').filter(
        (permission): permission is string => typeof permission === 'string',
      ),
      ...(initialEmployee
        ? { status }
        : {}),
    }

    try {
      await onSave(input)
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save this employee.')
      setSaving(false)
    }
  }

  return (
    <main className="hr-page">
      <div className="hr-form-backrow">
        <button type="button" className="hr-back-button" onClick={onBack}><ArrowLeft size={15} /> {initialEmployee ? 'Employee profile' : 'All Employees'}</button>
        <span>{initialEmployee ? `Employee ID: ${initialEmployee.employeeId}` : 'A unique employee ID will be assigned automatically.'}</span>
      </div>
      <header className="hr-page-header">
        <div><p>PEOPLE OPERATIONS</p><h1>{initialEmployee ? 'Edit Employee' : 'Add Employee'}</h1><span>{initialEmployee ? 'Update profile, branch assignment, permissions, and account status.' : 'Create an employee profile and login account.'}</span></div>
        <span className="hr-page-header__tag"><UserPlus size={15} /> Employee setup</span>
      </header>

      <div className="hr-data-notice" role="note">
        <Info size={17} aria-hidden="true" />
        <span>{initialEmployee
          ? 'Changes are saved to the employee service immediately.'
          : 'Creating this record also creates the employee login. The initial password is stored securely and is never shown again.'}</span>
      </div>
      {branchError && <div className="hr-form-error" role="alert">{branchError}</div>}
      {error && <div className="hr-form-error" role="alert">{error}</div>}

      <form className="hr-employee-form" onSubmit={handleSubmit}>
        <FormSection title="Personal information">
          <label>First name<input name="firstName" defaultValue={initialEmployee?.firstName ?? ''} required autoComplete="given-name" maxLength={100} /></label>
          <label>Last name<input name="lastName" defaultValue={initialEmployee?.lastName ?? ''} required autoComplete="family-name" maxLength={100} /></label>
          <label>Date of birth<input name="dateOfBirth" type="date" defaultValue={initialEmployee?.dateOfBirth ?? ''} /></label>
          <label>Gender<input name="gender" defaultValue={initialEmployee?.gender ?? ''} maxLength={50} /></label>
          <label>Mobile number<input name="mobileNumber" type="tel" defaultValue={initialEmployee?.mobileNumber ?? ''} required autoComplete="tel" maxLength={20} /></label>
          <label>Email<input name="email" type="email" defaultValue={initialEmployee?.email ?? ''} required autoComplete="email" maxLength={255} /></label>
          <label>Emergency contact<input name="emergencyContact" type="tel" defaultValue={initialEmployee?.emergencyContact ?? ''} maxLength={20} /></label>
          {!initialEmployee && <label>Initial password<input name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" /><small>At least 12 characters. Share it securely with the employee.</small></label>}
          {initialEmployee && <label>Reset password<input name="password" type="password" minLength={12} maxLength={128} autoComplete="new-password" /><small>Leave blank to keep the current password.</small></label>}
        </FormSection>

        <FormSection title="Address information">
          <label className="hr-field-wide">Present address<textarea name="presentAddress" rows={2} defaultValue={initialEmployee?.presentAddress ?? ''} maxLength={5000} /></label>
          <label className="hr-field-wide">Permanent address<textarea name="permanentAddress" rows={2} defaultValue={initialEmployee?.permanentAddress ?? ''} maxLength={5000} /></label>
          <label>State<input name="state" defaultValue={initialEmployee?.state ?? ''} maxLength={150} /></label>
          <label>District<input name="district" defaultValue={initialEmployee?.district ?? ''} maxLength={150} /></label>
          <label>PIN code<input name="pinCode" inputMode="numeric" defaultValue={initialEmployee?.pinCode ?? ''} maxLength={20} /></label>
        </FormSection>

        <FormSection title="Employment information">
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
          {initialEmployee && <label>Account status<select name="status" defaultValue={initialEmployee.status}>
            <option value="active">Active</option><option value="inactive">Inactive</option>
          </select></label>}
        </FormSection>

        <FormSection title="Bank details">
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
          <p>Employees can only use the selected capabilities. Administrators retain full access.</p>
          <div className="hr-permission-grid">
            {permissionChoices.map(permission => (
              <label key={permission.value}>
                <input
                  type="checkbox"
                  name="permissions"
                  value={permission.value}
                  defaultChecked={initialEmployee?.permissions?.includes(permission.value) ?? permission.value === 'members.read'}
                />
                <span>{permission.label}</span>
                <small>{permission.value}</small>
              </label>
            ))}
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
