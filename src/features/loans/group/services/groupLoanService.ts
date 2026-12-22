import axios from 'axios'
import apiClient from '../../../../services/apiClient'
import type { LoanGroup, LoanGroupMember, GroupLoanRecord } from '../data/groupLoanTypes'

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const response = error.response?.data as unknown
    if (response && typeof response === 'object' && 'message' in response && typeof response.message === 'string') {
      return response.message
    }
    if (response && typeof response === 'object' && 'error' in response && typeof response.error === 'string') {
      return response.error
    }
  }
  return error instanceof Error ? error.message : 'The group loan request could not be completed.'
}

async function listMembers(signal?: AbortSignal) {
  try {
    const response = await apiClient.get<{
      data: Array<{
        id: string
        name: string
        memberNumber: string
        mobileNumber: string
        kycStatus: 'Verified' | 'Pending'
      }>
    }>('/group-loan-groups/members', { signal })
    return response.data.data
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

async function listGroups(signal?: AbortSignal): Promise<LoanGroup[]> {
  try {
    const response = await apiClient.get<{
      data: Array<{
        id: string
        number: string
        name: string
        branch: string
        meetingDay: string
        formedOn: string
        status: LoanGroup['status']
        leaderId?: string
        treasurerId?: string
        assignedAgentId?: string
        assignedAgentName?: string
        center?: string
        meetingTime?: string
        meetingPlace?: string
        members: Array<LoanGroupMember & { isLeader?: boolean; isTreasurer?: boolean }>
      }>
    }>('/group-loan-groups', { signal })
    return response.data.data.map(group => ({
      id: group.number || group.id,
      name: group.name,
      branch: group.branch,
      meetingDay: group.meetingDay,
      formedOn: group.formedOn,
      status: group.status,
      leaderId: group.leaderId ?? group.members.find(member => member.isLeader)?.id,
      treasurerId: group.treasurerId ?? group.members.find(member => member.isTreasurer)?.id,
      assignedAgentId: group.assignedAgentId,
      assignedAgentName: group.assignedAgentName,
      center: group.center,
      meetingTime: group.meetingTime,
      meetingPlace: group.meetingPlace,
      members: group.members.map(member => ({
        id: member.id,
        name: member.name,
        memberSince: member.memberSince,
        savingsBalance: member.savingsBalance,
        kycStatus: member.kycStatus,
        isLeader: member.isLeader,
        isTreasurer: member.isTreasurer,
      })),
    }))
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

async function createGroup(input: {
  name: string
  branchId: string
  meetingDay: string
  formedOn: string
  memberIds: string[]
  leaderMemberId?: string
  treasurerMemberId?: string
  center?: string
  meetingTime?: string
  meetingPlace?: string
  assignedAgentId?: string
  assignedAgentName?: string
}): Promise<LoanGroup> {
  try {
    const response = await apiClient.post<{
      group: {
        id: string
        number: string
        name: string
        branch: string
        meetingDay: string
        formedOn: string
        status: LoanGroup['status']
        leaderId?: string
        treasurerId?: string
        assignedAgentId?: string
        assignedAgentName?: string
        center?: string
        meetingTime?: string
        meetingPlace?: string
        members: Array<LoanGroupMember & { isLeader?: boolean; isTreasurer?: boolean }>
      }
    }>('/group-loan-groups', input)
    const group = response.data.group
    return {
      id: group.number || group.id,
      name: group.name,
      branch: group.branch,
      meetingDay: group.meetingDay,
      formedOn: group.formedOn,
      status: group.status,
      leaderId: group.leaderId ?? group.members.find(member => member.isLeader)?.id,
      treasurerId: group.treasurerId ?? group.members.find(member => member.isTreasurer)?.id,
      assignedAgentId: group.assignedAgentId,
      assignedAgentName: group.assignedAgentName,
      center: group.center,
      meetingTime: group.meetingTime,
      meetingPlace: group.meetingPlace,
      members: group.members.map(member => ({
        id: member.id,
        name: member.name,
        memberSince: member.memberSince,
        savingsBalance: member.savingsBalance,
        kycStatus: member.kycStatus,
        isLeader: member.isLeader,
        isTreasurer: member.isTreasurer,
      })),
    }
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

async function listAccounts(overdueOnly = false, signal?: AbortSignal): Promise<GroupLoanRecord[]> {
  try {
    const response = await apiClient.get<{ data: Array<Omit<GroupLoanRecord, 'id'> & { id: string }> }>(
      overdueOnly ? '/group-loans/overdue' : '/group-loans',
      { signal },
    )
    return response.data.data.map(row => ({
      id: row.id,
      groupId: row.groupId,
      groupName: row.groupName,
      branch: row.branch,
      principal: row.principal,
      outstanding: row.outstanding,
      instalment: row.instalment,
      frequency: row.frequency,
      nextDue: row.nextDue,
      daysOverdue: row.daysOverdue,
      status: row.status,
    }))
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

async function getAccount(accountNumber: string, signal?: AbortSignal): Promise<{
    account: GroupLoanRecord & {
    schedule: Array<{ installmentNumber: number; dueDate: string; amount: number; paidAmount: number; principalAmount: number; interestAmount: number; principalPaid: number; interestPaid: number; status: string }>;
      transactions: Array<{ id: string; date: string; amount: number; paymentMethod: string; reference: string | null; receivedBy: string; principalAllocated: number | null; interestAllocated: number | null }>;
    memberAllocations: NonNullable<GroupLoanRecord['memberAllocations']>;
    };
  }> {
    try {
      const response = await apiClient.get<{
        account: GroupLoanRecord & {
          schedule: Array<{ installmentNumber: number; dueDate: string; amount: number; paidAmount: number; principalAmount: number; interestAmount: number; principalPaid: number; interestPaid: number; status: string }>;
          transactions: Array<{ id: string; date: string; amount: number; paymentMethod: string; reference: string | null; receivedBy: string; principalAllocated: number | null; interestAllocated: number | null }>;
          memberAllocations: NonNullable<GroupLoanRecord['memberAllocations']>;
        };
      }>(`/group-loans/${encodeURIComponent(accountNumber)}`, { signal })
      return response.data
    } catch (error) {
      throw new Error(getErrorMessage(error), { cause: error })
    }
  }

async function recordRepayment(
    accountNumber: string,
    input: {
      amount: number;
      paymentMethod: 'Cash' | 'Bank transfer' | 'UPI' | 'Cheque';
      reference?: string;
      idempotencyKey: string;
    },
  ): Promise<GroupLoanRecord & {
    schedule: Array<{ installmentNumber: number; dueDate: string; amount: number; paidAmount: number; principalAmount: number; interestAmount: number; principalPaid: number; interestPaid: number; status: string }>;
    transactions: Array<{ id: string; date: string; amount: number; paymentMethod: string; reference: string | null; receivedBy: string; principalAllocated: number | null; interestAllocated: number | null }>;
    memberAllocations: NonNullable<GroupLoanRecord['memberAllocations']>;
  }> {
    try {
      const response = await apiClient.post<{
        account: GroupLoanRecord & {
          schedule: Array<{ installmentNumber: number; dueDate: string; amount: number; paidAmount: number; principalAmount: number; interestAmount: number; principalPaid: number; interestPaid: number; status: string }>;
          transactions: Array<{ id: string; date: string; amount: number; paymentMethod: string; reference: string | null; receivedBy: string; principalAllocated: number | null; interestAllocated: number | null }>;
          memberAllocations: NonNullable<GroupLoanRecord['memberAllocations']>;
        };
      }>(`/group-loans/${encodeURIComponent(accountNumber)}/repayments`, input)
      return response.data.account
    } catch (error) {
      throw new Error(getErrorMessage(error), { cause: error })
  }
}

export default {
  listMembers,
  listGroups,
  createGroup,
  listAccounts,
  getAccount,
  recordRepayment,
}
