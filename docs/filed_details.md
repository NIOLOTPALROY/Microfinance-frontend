# Member Form Fields

Yeh document frontend ke member registration/edit form aur member record me dikhne wale fields ka short explanation deta hai. `*` wale fields form me required hain.

## Registration details

| Field | Explanation |
|---|---|
| Member ID | Server member save karne ke baad unique ID assign karta hai. Yeh read-only hai. |
| Registration date | Member registration ki tareekh. Naye member ke liye aaj ki date default hoti hai. |
| Branch | Branch jisme member register hoga. Default active branch pehle se select ho sakti hai. |

## Personal information

| Field | Explanation |
|---|---|
| First name * | Member ka pehla naam. |
| Last name * | Member ka surname ya aakhri naam. |
| Father / husband name * | Member ke father ya husband ka naam. |
| Date of birth * | Member ki janam tareekh. |
| Gender * | Female, Male, Other, ya Prefer not to say me se chunein. |
| Marital status | Single, Married, Widowed, Divorced, ya Separated. |
| Mobile number * | Member ka primary contact number. |
| Alternate mobile number | Dusra contact number, agar ho. |
| Email address | Member ka email address, agar ho. |
| Photograph | Member ki photo upload karein (JPEG, PNG, ya WebP). |

## Address information

| Field | Explanation |
|---|---|
| Village / town | Member ke gaon ya shehar ka naam. |
| Post office | Member ke area ka post office. |
| Police station | Area ka police station. |
| Gram panchayat / municipality | Local gram panchayat ya municipality ka naam. |
| District | Member ka district. |
| State | Member ka state. |
| PIN code | 6-digit postal PIN code. Kuch supported PIN codes par village/town, district aur state automatically fill hote hain; inhe edit bhi kar sakte hain. |
| Residence type | Own, Rented, ya Other. |
| Years at current address | Member is address par kitne saal se reh raha hai. |
| Present address | Member ka poora current address. |

## KYC and identity verification

| Field | Explanation |
|---|---|
| Aadhaar Number | 12-digit Aadhaar number. Diya gaya ho to identity proof type Aadhaar set hota hai. |
| PAN Number | Member ka PAN; PAN dene par identity proof type PAN hota hai, jab Aadhaar nahi diya gaya ho. |
| Voter ID | Member ka voter ID; Aadhaar/PAN na dene par identity proof type Voter ID hota hai. |
| NRLM ID | Member ka optional NRLM identification number. |
| Signature | Member ke signature ki supporting file. |
| Address Proof | Address verify karne ka supporting document. |
| ID Proof | Identity verify karne ka supporting document. |

Signature, Address Proof aur ID Proof ke liye JPEG, PNG, ya PDF file select karein. Aadhaar, PAN, Voter ID aur NRLM ID sensitive details hain; server responses me inke numbers masked rehte hain.

## Nominee information

| Field | Explanation |
|---|---|
| Nominee full name | Nominee/beneficiary ka poora naam. |
| Nominee mobile number | Nominee ka contact number. |
| Nominee address | Nominee ka poora address. |

## Bank account details

| Field | Explanation |
|---|---|
| Account holder name | Bank account par registered naam. |
| Bank name | Account rakhne wale bank ka naam. |
| Account number | Bank account number. Yeh sensitive detail hai aur server responses me masked rehta hai. |
| IFSC code | Bank branch ka IFSC code. |
| Account type | Savings, Current, ya Other. |
| Passbook / cancelled cheque | Bank account verify karne ke liye passbook ya cancelled cheque ki file. |
| Bank verification status | Pending, Verified, Rejected, ya Not required. Naye member ke liye default Pending hai. |

## Internal remarks

| Field | Explanation |
|---|---|
| Internal remarks | Staff ke internal review ya follow-up ke liye notes. |

## Record fields managed by the server

Yeh fields form me seedhe type nahi kiye jaate; server inhe banata, manage karta, ya masked form me frontend ko deta hai.

| Field | Explanation |
|---|---|
| Record ID (`id`) | Database me member record ki internal unique key. |
| Member number (`memberNumber`) | Member ko diya gaya display/registration number. |
| Branch ID / name | Selected branch ki internal ID aur display name. |
| Status | Member ka registration/member status; jaise draft, approved, active, ya inactive. |
| Created by / created at | Record banane wale user aur record creation time, jab available ho. |
| Photograph reference | Private storage me member photo ka reference; actual photo signed URL se load hoti hai. |
| Identity proof type / masked number | Aadhaar, PAN, ya Voter ID type aur uska masked number. |
| NRLM ID / PAN / Voter ID (masked) | Sensitive IDs ke masked display values. |
| KYC document references | Uploaded KYC files ke private storage references. |
| Bank account number (masked) | Bank account number ka masked display value. |
| Bank document reference | Uploaded passbook/cancelled cheque file ka private storage reference. |
