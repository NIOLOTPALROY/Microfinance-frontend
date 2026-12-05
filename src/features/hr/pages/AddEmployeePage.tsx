import { useState, type FormEvent, type ReactNode } from 'react'
import { ArrowLeft, Info, LockKeyhole, Save, UserPlus } from 'lucide-react'
import type { EmployeeRecord } from '../types'

type Props = {
  onBack: () => void
  initialEmployee?: EmployeeRecord
  onSave?: (employee: EmployeeRecord) => void
}

function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="hr-form-section"><h2>{title}</h2><div className="hr-form-grid">{children}</div></section>
}

export default function AddEmployeePage({ onBack, initialEmployee, onSave }: Props) {
  const [error, setError] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!initialEmployee || !onSave) {
      setError('No employee API is configured. Nothing was saved. Connect the approved employee API before creating records.')
      return
    }

    const formData = new FormData(event.currentTarget)
    const getValue = (name: string, existing: string) => String(formData.get(name) ?? existing).trim()
    onSave({
      ...initialEmployee,
      firstName: getValue('firstName', initialEmployee.firstName),
      lastName: getValue('lastName', initialEmployee.lastName),
      dateOfBirth: getValue('dateOfBirth', initialEmployee.dateOfBirth),
      gender: getValue('gender', initialEmployee.gender),
      mobileNumber: getValue('mobileNumber', initialEmployee.mobileNumber),
      email: getValue('email', initialEmployee.email),
      emergencyContact: getValue('emergencyContact', initialEmployee.emergencyContact),
      presentAddress: getValue('presentAddress', initialEmployee.presentAddress),
      permanentAddress: getValue('permanentAddress', initialEmployee.permanentAddress),
      state: getValue('state', initialEmployee.state),
      district: getValue('district', initialEmployee.district),
      pinCode: getValue('pinCode', initialEmployee.pinCode),
      joiningDate: getValue('joiningDate', initialEmployee.joiningDate),
      department: getValue('department', initialEmployee.department),
      designation: getValue('designation', initialEmployee.designation),
      branchId: getValue('branchId', initialEmployee.branchId),
      branchName: getValue('branchName', initialEmployee.branchName),
      reportingManager: getValue('reportingManager', initialEmployee.reportingManager),
      employmentType: getValue('employmentType', initialEmployee.employmentType),
      probationPeriod: getValue('probationPeriod', initialEmployee.probationPeriod),
      status: getValue('status', initialEmployee.status),
    })
  }

  return (
    <main className="hr-page">
      <div className="hr-form-backrow">
        <button type="button" className="hr-back-button" onClick={onBack}><ArrowLeft size={15} /> All Employees</button>
        <span>{initialEmployee ? `Employee ID: ${initialEmployee.employeeId}` : 'Employee ID is assigned by the backend when an employee is created.'}</span>
      </div>
      <header className="hr-page-header">
        <div><p>PEOPLE OPERATIONS</p><h1>{initialEmployee ? 'Edit Employee Profile' : 'Add Employee'}</h1><span>{initialEmployee ? 'Update available profile information for this employee.' : "Enter the employee's personal and employment details."}</span></div>
        <span className="hr-page-header__tag"><UserPlus size={15} /> Employee setup</span>
      </header>

      <div className="hr-data-notice" role="note">
        <Info size={17} aria-hidden="true" />
        <span>{initialEmployee
          ? 'DEMO DATA: changes update this employee profile in the current frontend session only.'
          : 'This form is not connected to an employee API. Submitting will not create or retain a record.'}</span>
      </div>
      {error && <div className="hr-form-error" role="alert">{error}</div>}

      <form className="hr-employee-form" onSubmit={handleSubmit}>
        <FormSection title="Personal information">
          <label>Employee photograph<input type="file" accept=".jpg,.jpeg,.png" disabled aria-describedby="hr-upload-note" /></label>
          <label>First name<input name="firstName" defaultValue={initialEmployee?.firstName ?? ''} required autoComplete="given-name" /></label>
          <label>Last name<input name="lastName" defaultValue={initialEmployee?.lastName ?? ''} required autoComplete="family-name" /></label>
          <label>Date of birth<input name="dateOfBirth" type="date" defaultValue={initialEmployee?.dateOfBirth ?? ''} /></label>
          <label>Gender<input name="gender" defaultValue={initialEmployee?.gender ?? ''} /></label>
          <label>Mobile number<input name="mobileNumber" type="tel" defaultValue={initialEmployee?.mobileNumber ?? ''} required autoComplete="tel" /></label>
          <label>Email<input name="email" type="email" defaultValue={initialEmployee?.email ?? ''} autoComplete="email" /></label>
          <label>Emergency contact<input name="emergencyContact" type="tel" defaultValue={initialEmployee?.emergencyContact ?? ''} /></label>
        </FormSection>

        <FormSection title="Address information">
          <label className="hr-field-wide">Present address<textarea name="presentAddress" rows={2} defaultValue={initialEmployee?.presentAddress ?? ''} /></label>
          <label className="hr-field-wide">Permanent address<textarea name="permanentAddress" rows={2} defaultValue={initialEmployee?.permanentAddress ?? ''} /></label>
          <label>State<input name="state" defaultValue={initialEmployee?.state ?? ''} /></label>
          <label>District<input name="district" defaultValue={initialEmployee?.district ?? ''} /></label>
          <label>PIN code<input name="pinCode" inputMode="numeric" defaultValue={initialEmployee?.pinCode ?? ''} /></label>
        </FormSection>

        <FormSection title="Employment information">
          <label>Employee ID<input value={initialEmployee?.employeeId ?? 'Generated by backend'} readOnly /></label>
          <label>Joining date<input name="joiningDate" type="date" defaultValue={initialEmployee?.joiningDate ?? ''} required /></label>
          <label>Department<input name="department" defaultValue={initialEmployee?.department ?? ''} required /></label>
          <label>Designation<input name="designation" defaultValue={initialEmployee?.designation ?? ''} required /></label>
          <label>Branch ID<input name="branchId" defaultValue={initialEmployee?.branchId ?? ''} required /></label>
          <label>Branch name<input name="branchName" defaultValue={initialEmployee?.branchName ?? ''} required /></label>
          <label>Reporting manager<input name="reportingManager" defaultValue={initialEmployee?.reportingManager ?? ''} /></label>
          <label>Employment type<input name="employmentType" defaultValue={initialEmployee?.employmentType ?? ''} required /></label>
          <label>Probation period<input name="probationPeriod" defaultValue={initialEmployee?.probationPeriod ?? ''} /></label>
          <label>Employment status<input name="status" defaultValue={initialEmployee?.status ?? ''} required /></label>
        </FormSection>

        <section className="hr-form-section hr-sensitive-section">
          <h2><LockKeyhole size={16} /> Bank and document information</h2>
          <p>Bank, PAN, identity-document, and employee-file fields are not enabled because this project has no HR field-level permissions, secure employee API, or upload service. They should be added after those contracts are confirmed.</p>
          <span id="hr-upload-note">Photograph and document uploads are unavailable until a secure upload API is provided.</span>
        </section>

        <footer className="hr-form-actions">
          <button type="button" className="hr-secondary-button" onClick={onBack}>Cancel</button>
          <button type="submit" className="hr-primary-button"><Save size={15} /> {initialEmployee ? 'Save Profile Changes' : 'Save Employee'}</button>
        </footer>
      </form>
    </main>
  )
}
