/**
 * Realistic Mock Data for Karmika Police Portal
 * Covers both:
 * 1. Worker Verification Requests (submitted by hiring companies)
 * 2. Company Verification Requests (submitted by registered cooperatives/employers)
 */

export const INITIAL_WORKER_REQUESTS = [
  {
    id: 'WR-1024',
    workerName: 'Rahul Sharma',
    phone: '+91 98765 41024',
    dob: '14 May 1994',
    address: 'H.No. 412, Sector 22-B',
    city: 'Chandigarh',
    state: 'Chandigarh (UT)',
    idType: 'Aadhaar Card',
    maskedIdNumber: 'XXXX-XXXX-8921',
    companyName: 'ABC Labour Cooperative Society Ltd.',
    companyLocation: 'Sector 22, Chandigarh',
    jobRole: 'Senior Electrical Technician',
    jobType: 'Commercial Maintenance Contract',
    requestDate: '11 Sep 2026',
    status: 'pending', // 'pending' | 'approved' | 'rejected'
    policeStation: 'Sector 22 Central Police Station, Chandigarh',
    stationDistrict: 'Chandigarh Central Division',
    remarks: '',
    rejectionReason: '',
    verifiedAt: null,
    documents: [
      { id: 'doc_1', title: 'National Identity Proof (Aadhaar)', type: 'Identity Proof', status: 'Attached', filename: 'aadhaar_rahul_sharma_masked.pdf', date: '11 Sep 2026' },
      { id: 'doc_2', title: 'Permanent Residence Verification', type: 'Address Proof', status: 'Attached', filename: 'electricity_bill_residence.pdf', date: '11 Sep 2026' },
      { id: 'doc_3', title: 'ITI Electrical Trade Certification', type: 'Trade Skill', status: 'Attached', filename: 'iti_electrical_cert.pdf', date: '11 Sep 2026' }
    ]
  },
  {
    id: 'WR-1025',
    workerName: 'Priya Singh',
    phone: '+91 98112 55025',
    dob: '22 Aug 1997',
    address: 'Plot 78, Phase 7, Industrial Area',
    city: 'Mohali',
    state: 'Punjab',
    idType: 'Voter Identity Card',
    maskedIdNumber: 'EPIC-PB-XXXX-4412',
    companyName: 'Apex Facility Management Cooperative',
    companyLocation: 'Phase 7, Mohali',
    jobRole: 'Plumbing & Pipe Network Specialist',
    jobType: 'Residential Water Infrastructure',
    requestDate: '10 Sep 2026',
    status: 'pending',
    policeStation: 'Phase 7 Police Station, SAS Nagar',
    stationDistrict: 'SAS Nagar Mohali Division',
    remarks: '',
    rejectionReason: '',
    verifiedAt: null,
    documents: [
      { id: 'doc_1', title: 'Voter Identity Card', type: 'Identity Proof', status: 'Attached', filename: 'voter_id_priya_singh.pdf', date: '10 Sep 2026' },
      { id: 'doc_2', title: 'Domicile Certificate', type: 'Address Proof', status: 'Attached', filename: 'punjab_domicile_cert.pdf', date: '10 Sep 2026' }
    ]
  },
  {
    id: 'WR-1026',
    workerName: 'Amit Kumar',
    phone: '+91 98450 78026',
    dob: '03 Feb 1991',
    address: 'Flat 204, Green Enclave, Zirakpur',
    city: 'Zirakpur',
    state: 'Punjab',
    idType: 'Aadhaar Card',
    maskedIdNumber: 'XXXX-XXXX-6345',
    companyName: 'Metro Buildcon Labour Union',
    companyLocation: 'Zirakpur Bypass',
    jobRole: 'Masonry & Concrete Craftsman',
    jobType: 'Urban High-Rise Infrastructure',
    requestDate: '09 Sep 2026',
    status: 'pending',
    policeStation: 'Zirakpur Main Police Station',
    stationDistrict: 'Dera Bassi Sub-Division',
    remarks: '',
    rejectionReason: '',
    verifiedAt: null,
    documents: [
      { id: 'doc_1', title: 'Aadhaar Identity Verification', type: 'Identity Proof', status: 'Attached', filename: 'aadhaar_amit_kumar.pdf', date: '09 Sep 2026' },
      { id: 'doc_2', title: 'Bank Passbook with Residential Address', type: 'Address Proof', status: 'Attached', filename: 'bank_statement_zirakpur.pdf', date: '09 Sep 2026' }
    ]
  },
  {
    id: 'WR-1027',
    workerName: 'Sunita Devi',
    phone: '+91 97230 44027',
    dob: '18 Nov 1993',
    address: 'Village Burail, Sector 45',
    city: 'Chandigarh',
    state: 'Chandigarh (UT)',
    idType: 'Aadhaar Card',
    maskedIdNumber: 'XXXX-XXXX-7119',
    companyName: 'QuickServe Facility Management',
    companyLocation: 'Sector 34, Chandigarh',
    jobRole: 'Sanitation & Hygiene Supervisor',
    jobType: 'Hospital Sanitation Contract',
    requestDate: '08 Sep 2026',
    status: 'pending',
    policeStation: 'Sector 34 Police Station, Chandigarh',
    stationDistrict: 'South District Chandigarh',
    remarks: '',
    rejectionReason: '',
    verifiedAt: null,
    documents: [
      { id: 'doc_1', title: 'Aadhaar Card Proof', type: 'Identity Proof', status: 'Attached', filename: 'aadhaar_sunita_devi.pdf', date: '08 Sep 2026' },
      { id: 'doc_2', title: 'Rent Agreement / Residence Proof', type: 'Address Proof', status: 'Attached', filename: 'rent_agreement_burail.pdf', date: '08 Sep 2026' }
    ]
  },
  {
    id: 'WR-1028',
    workerName: 'Vikram Rathore',
    phone: '+91 94191 32028',
    dob: '30 Jun 1989',
    address: 'Qtr 54, Police Line Colony, Sector 26',
    city: 'Chandigarh',
    state: 'Chandigarh (UT)',
    idType: 'Driving License',
    maskedIdNumber: 'DL-CH-XXXX-0992',
    companyName: 'Apex Facility Management Cooperative',
    companyLocation: 'Phase 7, Mohali',
    jobRole: 'Heavy Machinery & Forklift Operator',
    jobType: 'Logistics Warehouse Operations',
    requestDate: '07 Sep 2026',
    status: 'pending',
    policeStation: 'Sector 26 Police Station, Chandigarh',
    stationDistrict: 'East District Chandigarh',
    remarks: '',
    rejectionReason: '',
    verifiedAt: null,
    documents: [
      { id: 'doc_1', title: 'Commercial Driving License', type: 'Identity & Skill', status: 'Attached', filename: 'dl_heavy_vikram.pdf', date: '07 Sep 2026' }
    ]
  },
  {
    id: 'WR-1029',
    workerName: 'Harpreet Singh',
    phone: '+91 99140 12029',
    dob: '12 Jan 1995',
    address: 'Kharar Main Road, Desumajra',
    city: 'Kharar',
    state: 'Punjab',
    idType: 'Aadhaar Card',
    maskedIdNumber: 'XXXX-XXXX-3341',
    companyName: 'ABC Labour Cooperative Society Ltd.',
    companyLocation: 'Sector 22, Chandigarh',
    jobRole: 'HVAC & Air Conditioning Technician',
    jobType: 'Commercial Mall HVAC Maintenance',
    requestDate: '06 Sep 2026',
    status: 'pending',
    policeStation: 'Kharar City Police Station',
    stationDistrict: 'SAS Nagar Mohali Division',
    remarks: '',
    rejectionReason: '',
    verifiedAt: null,
    documents: [
      { id: 'doc_1', title: 'Aadhaar ID Card', type: 'Identity Proof', status: 'Attached', filename: 'aadhaar_harpreet.pdf', date: '06 Sep 2026' }
    ]
  },
  {
    id: 'WR-1030',
    workerName: 'Mohammad Shahid',
    phone: '+91 98881 99030',
    dob: '05 Sep 1996',
    address: 'Bapu Dham Colony, Sector 26',
    city: 'Chandigarh',
    state: 'Chandigarh (UT)',
    idType: 'Aadhaar Card',
    maskedIdNumber: 'XXXX-XXXX-9014',
    companyName: 'Urban Craft Guild',
    companyLocation: 'Sector 8, Chandigarh',
    jobRole: 'Carpentry & Architectural Millwork',
    jobType: 'Residential Interior Projects',
    requestDate: '05 Sep 2026',
    status: 'pending',
    policeStation: 'Sector 26 Police Station, Chandigarh',
    stationDistrict: 'East District Chandigarh',
    remarks: '',
    rejectionReason: '',
    verifiedAt: null,
    documents: [
      { id: 'doc_1', title: 'Aadhaar Card', type: 'Identity Proof', status: 'Attached', filename: 'aadhaar_shahid.pdf', date: '05 Sep 2026' }
    ]
  },
  {
    id: 'WR-1031',
    workerName: 'Kavita Rani',
    phone: '+91 97790 55031',
    dob: '28 Jul 1998',
    address: 'Sector 15-C, House 210',
    city: 'Chandigarh',
    state: 'Chandigarh (UT)',
    idType: 'Aadhaar Card',
    maskedIdNumber: 'XXXX-XXXX-5512',
    companyName: 'ABC Labour Cooperative Society Ltd.',
    companyLocation: 'Sector 22, Chandigarh',
    jobRole: 'Senior Housekeeping & Ward Caregiver',
    jobType: 'Elderly Care & Domestic Assistance',
    requestDate: '05 Sep 2026',
    status: 'pending',
    policeStation: 'Sector 17 Central Police Station',
    stationDistrict: 'Central District Chandigarh',
    remarks: '',
    rejectionReason: '',
    verifiedAt: null,
    documents: [
      { id: 'doc_1', title: 'Aadhaar ID Proof', type: 'Identity Proof', status: 'Attached', filename: 'aadhaar_kavita.pdf', date: '05 Sep 2026' }
    ]
  },
  {
    id: 'WR-1032',
    workerName: 'Deepak Verma',
    phone: '+91 98150 44032',
    dob: '10 Oct 1992',
    address: 'Phase 1, Ram Darbar',
    city: 'Chandigarh',
    state: 'Chandigarh (UT)',
    idType: 'Voter ID Card',
    maskedIdNumber: 'EPIC-CH-XXXX-9821',
    companyName: 'Shivalik Infra Works Ltd.',
    companyLocation: 'Industrial Area Phase 2, Chandigarh',
    jobRole: 'Welder & Structural Steel Fabricator',
    jobType: 'Heavy Structural Fabrication',
    requestDate: '04 Sep 2026',
    status: 'pending',
    policeStation: 'Sector 31 Police Station, Chandigarh',
    stationDistrict: 'South District Chandigarh',
    remarks: '',
    rejectionReason: '',
    verifiedAt: null,
    documents: [
      { id: 'doc_1', title: 'Voter Card ID', type: 'Identity Proof', status: 'Attached', filename: 'voter_deepak.pdf', date: '04 Sep 2026' }
    ]
  },
  {
    id: 'WR-1033',
    workerName: 'Gurpreet Kaur',
    phone: '+91 98721 33033',
    dob: '15 Mar 1999',
    address: 'Sector 70, HIG Flats 34',
    city: 'Mohali',
    state: 'Punjab',
    idType: 'Aadhaar Card',
    maskedIdNumber: 'XXXX-XXXX-1982',
    companyName: 'Apex Facility Management Cooperative',
    companyLocation: 'Phase 7, Mohali',
    jobRole: 'Landscape & Horticulture Specialist',
    jobType: 'Township Greenery Management',
    requestDate: '03 Sep 2026',
    status: 'pending',
    policeStation: 'Mataur Police Station, Sector 70 Mohali',
    stationDistrict: 'SAS Nagar Mohali Division',
    remarks: '',
    rejectionReason: '',
    verifiedAt: null,
    documents: [
      { id: 'doc_1', title: 'Aadhaar Identification', type: 'Identity Proof', status: 'Attached', filename: 'aadhaar_gurpreet.pdf', date: '03 Sep 2026' }
    ]
  },
  {
    id: 'WR-1034',
    workerName: 'Rajesh Chauhan',
    phone: '+91 94170 88034',
    dob: '02 Apr 1988',
    address: 'Sector 19-D, Street 5',
    city: 'Chandigarh',
    state: 'Chandigarh (UT)',
    idType: 'Aadhaar Card',
    maskedIdNumber: 'XXXX-XXXX-7721',
    companyName: 'Metro Buildcon Labour Union',
    companyLocation: 'Zirakpur Bypass',
    jobRole: 'Master Painter & Surface Finisher',
    jobType: 'Commercial Facade Restoration',
    requestDate: '02 Sep 2026',
    status: 'pending',
    policeStation: 'Sector 19 Police Station, Chandigarh',
    stationDistrict: 'East District Chandigarh',
    remarks: '',
    rejectionReason: '',
    verifiedAt: null,
    documents: [
      { id: 'doc_1', title: 'Aadhaar Card Copy', type: 'Identity Proof', status: 'Attached', filename: 'aadhaar_rajesh.pdf', date: '02 Sep 2026' }
    ]
  },
  {
    id: 'WR-1035',
    workerName: 'Sanjay Rawat',
    phone: '+91 98885 66035',
    dob: '19 Dec 1993',
    address: 'Kaimbwala Village, Near Sukhna Lake',
    city: 'Chandigarh',
    state: 'Chandigarh (UT)',
    idType: 'Aadhaar Card',
    maskedIdNumber: 'XXXX-XXXX-4091',
    companyName: 'Urban Craft Guild',
    companyLocation: 'Sector 8, Chandigarh',
    jobRole: 'General Maintenance & Handyman',
    jobType: 'Facility Support Services',
    requestDate: '01 Sep 2026',
    status: 'pending',
    policeStation: 'Sector 3 Police Station, Chandigarh',
    stationDistrict: 'North District Chandigarh',
    remarks: '',
    rejectionReason: '',
    verifiedAt: null,
    documents: [
      { id: 'doc_1', title: 'Aadhaar Card Copy', type: 'Identity Proof', status: 'Attached', filename: 'aadhaar_sanjay.pdf', date: '01 Sep 2026' }
    ]
  },
  // Already Verified Workers
  {
    id: 'WR-1011',
    workerName: 'Manoj Tiwari',
    phone: '+91 98140 33011',
    dob: '08 Aug 1990',
    address: 'Sector 40-C, House 812',
    city: 'Chandigarh',
    state: 'Chandigarh (UT)',
    idType: 'Aadhaar Card',
    maskedIdNumber: 'XXXX-XXXX-3382',
    companyName: 'ABC Labour Cooperative Society Ltd.',
    companyLocation: 'Sector 22, Chandigarh',
    jobRole: 'Senior Electrical Technician',
    jobType: 'Substation Operations Contract',
    requestDate: '24 Aug 2026',
    status: 'approved',
    policeStation: 'Sector 39 Police Station, Chandigarh',
    stationDistrict: 'South District Chandigarh',
    remarks: 'Clear criminal background. Residential address verified via beat officer physically on 27 Aug 2026.',
    rejectionReason: '',
    verifiedAt: '28 Aug 2026',
    documents: [
      { id: 'doc_1', title: 'Aadhaar Identification', type: 'Identity Proof', status: 'Verified', filename: 'aadhaar_manoj.pdf', date: '24 Aug 2026' },
      { id: 'doc_2', title: 'Police Clearance Certificate', type: 'Official Clearance', status: 'Verified', filename: 'pcc_clearance_chd_892.pdf', date: '28 Aug 2026' }
    ]
  },
  {
    id: 'WR-1012',
    workerName: 'Baldev Singh',
    phone: '+91 98760 11012',
    dob: '14 Jan 1987',
    address: 'Phase 5, SAS Nagar',
    city: 'Mohali',
    state: 'Punjab',
    idType: 'Aadhaar Card',
    maskedIdNumber: 'XXXX-XXXX-1994',
    companyName: 'Apex Facility Management Cooperative',
    companyLocation: 'Phase 7, Mohali',
    jobRole: 'Master Plumbing & Water Network Lead',
    jobType: 'Municipal Water Line Maintenance',
    requestDate: '22 Aug 2026',
    status: 'approved',
    policeStation: 'Phase 1 Police Station, Mohali',
    stationDistrict: 'SAS Nagar Mohali Division',
    remarks: 'No prior criminal complaints. Character certificate validated.',
    rejectionReason: '',
    verifiedAt: '26 Aug 2026',
    documents: [
      { id: 'doc_1', title: 'Aadhaar Copy', type: 'Identity Proof', status: 'Verified', filename: 'aadhaar_baldev.pdf', date: '22 Aug 2026' }
    ]
  },
  // Rejected Worker Requests
  {
    id: 'WR-1008',
    workerName: 'Kishore Yadav',
    phone: '+91 97123 99008',
    dob: '11 Jul 1993',
    address: 'Plot 18, Dadu Majra Colony',
    city: 'Chandigarh',
    state: 'Chandigarh (UT)',
    idType: 'Aadhaar Card',
    maskedIdNumber: 'XXXX-XXXX-9102',
    companyName: 'Shivalik Infra Works Ltd.',
    companyLocation: 'Industrial Area Phase 2, Chandigarh',
    jobRole: 'Site Security & Material Guard',
    jobType: 'Warehouse Guarding',
    requestDate: '18 Aug 2026',
    status: 'rejected',
    policeStation: 'Sector 39 Police Station, Chandigarh',
    stationDistrict: 'South District Chandigarh',
    remarks: 'Active chargesheet recorded under Section 380 IPC pending at judicial magistrate court.',
    rejectionReason: 'Criminal Record Found / Pending Charges',
    verifiedAt: '21 Aug 2026',
    documents: [
      { id: 'doc_1', title: 'Aadhaar Copy', type: 'Identity Proof', status: 'Flagged', filename: 'aadhaar_kishore.pdf', date: '18 Aug 2026' }
    ]
  },
  {
    id: 'WR-1009',
    workerName: 'Ramanjit Sandhu',
    phone: '+91 98880 77009',
    dob: '04 Dec 1995',
    address: 'Street 4, Sector 56',
    city: 'Chandigarh',
    state: 'Chandigarh (UT)',
    idType: 'Voter ID',
    maskedIdNumber: 'EPIC-CH-XXXX-6112',
    companyName: 'QuickServe Facility Management',
    companyLocation: 'Sector 34, Chandigarh',
    jobRole: 'Commercial Cleaning Worker',
    jobType: 'Corporate Office Cleaning',
    requestDate: '15 Aug 2026',
    status: 'rejected',
    policeStation: 'Sector 39 Police Station, Chandigarh',
    stationDistrict: 'South District Chandigarh',
    remarks: 'Applicant not found residing at stated address during local beat officer physical inquiry.',
    rejectionReason: 'Address Not Traced / Untraceable Residence',
    verifiedAt: '19 Aug 2026',
    documents: [
      { id: 'doc_1', title: 'Voter ID', type: 'Identity Proof', status: 'Flagged', filename: 'voter_ramanjit.pdf', date: '15 Aug 2026' }
    ]
  }
];

export const INITIAL_COMPANY_REQUESTS = [
  {
    id: 'CR-2041',
    companyName: 'ABC Labour Cooperative Society Ltd.',
    cin: 'COOP-CH-2021-89412',
    companyType: 'Worker Cooperative / Labour Society',
    registrationDate: '14 Feb 2021',
    address: 'SCO 142-143, Sector 22-B',
    city: 'Chandigarh',
    state: 'Chandigarh (UT)',
    contactEmail: 'compliance@abclabourcoop.in',
    contactPhone: '+91 172 284 9012',
    authorizedPerson: {
      name: 'Dr. Gurmeet Singh Dhillon',
      designation: 'Managing Director & Secretary',
      phone: '+91 98140 76543',
      email: 'md@abclabourcoop.in'
    },
    requestDate: '11 Sep 2026',
    status: 'pending', // 'pending' | 'approved' | 'rejected'
    policeStation: 'Sector 17 Police Station (Economic Offences Wing)',
    stationDistrict: 'Central District Chandigarh',
    remarks: '',
    rejectionReason: '',
    verifiedAt: null,
    documents: [
      { id: 'cdoc_1', title: 'State Cooperative Registration Certificate', type: 'Statutory Registration', status: 'Attached', filename: 'coop_reg_chd_89412.pdf', date: '11 Sep 2026' },
      { id: 'cdoc_2', title: 'Commercial Head Office Lease Deed & Electricity Bill', type: 'Address Proof', status: 'Attached', filename: 'lease_sco142_sec22.pdf', date: '11 Sep 2026' },
      { id: 'cdoc_3', title: 'Goods & Services Tax (GSTIN) Certificate', type: 'Tax Verification', status: 'Attached', filename: 'gst_certificate_abc.pdf', date: '11 Sep 2026' }
    ]
  },
  {
    id: 'CR-2042',
    companyName: 'XYZ Workforce Solutions Pvt Ltd',
    cin: 'U74999PB2022PTC054812',
    companyType: 'Private Limited (Staffing & Services)',
    registrationDate: '08 May 2022',
    address: 'Tower B, 4th Floor, Bestech Business Square, Sector 66',
    city: 'Mohali',
    state: 'Punjab',
    contactEmail: 'legal@xyzworkforce.com',
    contactPhone: '+91 172 400 3211',
    authorizedPerson: {
      name: 'Rajiv Malhotra',
      designation: 'Vice President - HR & Compliance',
      phone: '+91 98880 12345',
      email: 'rajiv.malhotra@xyzworkforce.com'
    },
    requestDate: '10 Sep 2026',
    status: 'pending',
    policeStation: 'Sector 66 IT City Police Station, Mohali',
    stationDistrict: 'SAS Nagar Mohali Division',
    remarks: '',
    rejectionReason: '',
    verifiedAt: null,
    documents: [
      { id: 'cdoc_1', title: 'Ministry of Corporate Affairs (MCA) Certificate of Incorporation', type: 'Incorporation Proof', status: 'Attached', filename: 'mca_coi_xyzworkforce.pdf', date: '10 Sep 2026' },
      { id: 'cdoc_2', title: 'Board Resolution for Karmika Onboarding', type: 'Authorization', status: 'Attached', filename: 'board_res_karmika.pdf', date: '10 Sep 2026' }
    ]
  },
  {
    id: 'CR-2043',
    companyName: 'QuickServe Technologies & Logistics',
    cin: 'U63090CH2023PTC049910',
    companyType: 'Technology Platform & Delivery Cooperative',
    registrationDate: '20 Oct 2023',
    address: 'Plot 39, Industrial Area Phase 1',
    city: 'Chandigarh',
    state: 'Chandigarh (UT)',
    contactEmail: 'operations@quickservetech.in',
    contactPhone: '+91 172 265 8890',
    authorizedPerson: {
      name: 'Ananya Roy',
      designation: 'Chief Operations Officer',
      phone: '+91 97790 34567',
      email: 'ananya@quickservetech.in'
    },
    requestDate: '09 Sep 2026',
    status: 'pending',
    policeStation: 'Industrial Area Police Station, Chandigarh',
    stationDistrict: 'East District Chandigarh',
    remarks: '',
    rejectionReason: '',
    verifiedAt: null,
    documents: [
      { id: 'cdoc_1', title: 'Certificate of Incorporation', type: 'Statutory', status: 'Attached', filename: 'coi_quickserve.pdf', date: '09 Sep 2026' },
      { id: 'cdoc_2', title: 'Shop & Commercial Establishment License', type: 'Municipal License', status: 'Attached', filename: 'shop_est_license_chd.pdf', date: '09 Sep 2026' }
    ]
  },
  {
    id: 'CR-2044',
    companyName: 'Metro Buildcon Infrastructure Union',
    cin: 'COOP-PB-2019-33104',
    companyType: 'Labour Contract Union',
    registrationDate: '02 Jun 2019',
    address: 'Kalka-Zirakpur Highway, Near Patiala Chowk',
    city: 'Zirakpur',
    state: 'Punjab',
    contactEmail: 'admin@metrobuildcon.org',
    contactPhone: '+91 1762 254 300',
    authorizedPerson: {
      name: 'Sardar Jagdish Singh Gill',
      designation: 'President',
      phone: '+91 94170 56789',
      email: 'president@metrobuildcon.org'
    },
    requestDate: '08 Sep 2026',
    status: 'pending',
    policeStation: 'Zirakpur Police Station',
    stationDistrict: 'Dera Bassi Sub-Division',
    remarks: '',
    rejectionReason: '',
    verifiedAt: null,
    documents: [
      { id: 'cdoc_1', title: 'Labour Union Registrar Registration Certificate', type: 'Statutory', status: 'Attached', filename: 'union_reg_metro.pdf', date: '08 Sep 2026' }
    ]
  },
  {
    id: 'CR-2045',
    companyName: 'Apex Facility Management Cooperative',
    cin: 'COOP-PB-2020-55912',
    companyType: 'Worker Service Cooperative',
    registrationDate: '19 Aug 2020',
    address: 'SCO 88, Phase 7, SAS Nagar',
    city: 'Mohali',
    state: 'Punjab',
    contactEmail: 'contact@apexfacility.coop',
    contactPhone: '+91 172 509 1122',
    authorizedPerson: {
      name: 'Vipin Mehra',
      designation: 'General Secretary',
      phone: '+91 98150 99881',
      email: 'vipin@apexfacility.coop'
    },
    requestDate: '07 Sep 2026',
    status: 'pending',
    policeStation: 'Phase 7 Police Station, Mohali',
    stationDistrict: 'SAS Nagar Mohali Division',
    remarks: '',
    rejectionReason: '',
    verifiedAt: null,
    documents: [
      { id: 'cdoc_1', title: 'Cooperative Society Registration', type: 'Statutory', status: 'Attached', filename: 'apex_coop_cert.pdf', date: '07 Sep 2026' }
    ]
  },
  // Already Verified Companies
  {
    id: 'CR-2015',
    companyName: 'Shivalik Skilled Workforce Cooperative',
    cin: 'COOP-CH-2018-12845',
    companyType: 'State Certified Labour Federation',
    registrationDate: '11 Jan 2018',
    address: 'Sector 18-C, Madhya Marg',
    city: 'Chandigarh',
    state: 'Chandigarh (UT)',
    contactEmail: 'desk@shivalikworkforce.in',
    contactPhone: '+91 172 277 4410',
    authorizedPerson: {
      name: 'Balkaran Sharma',
      designation: 'Registrar Representative',
      phone: '+91 98720 33445',
      email: 'balkaran@shivalikworkforce.in'
    },
    requestDate: '20 Aug 2026',
    status: 'approved',
    policeStation: 'Sector 19 Police Station, Chandigarh',
    stationDistrict: 'East District Chandigarh',
    remarks: 'All statutory records verified. Commercial office inspected with zero non-compliances.',
    rejectionReason: '',
    verifiedAt: '25 Aug 2026',
    documents: [
      { id: 'cdoc_1', title: 'Registration Certificate', type: 'Statutory', status: 'Verified', filename: 'shivalik_cert.pdf', date: '20 Aug 2026' }
    ]
  },
  // Rejected Company Requests
  {
    id: 'CR-2009',
    companyName: 'Delta Manpower Contractors Pvt Ltd',
    cin: 'U74110CH2024PTC099124',
    companyType: 'Private Limited',
    registrationDate: '05 Jan 2024',
    address: 'Booth 12, Sub-City Centre, Sector 34',
    city: 'Chandigarh',
    state: 'Chandigarh (UT)',
    contactEmail: 'contact@deltamanpower.fake',
    contactPhone: '+91 99999 00000',
    authorizedPerson: {
      name: 'Unknown / Shell Director',
      designation: 'Director',
      phone: '+91 99999 00000',
      email: 'shell@deltamanpower.fake'
    },
    requestDate: '12 Aug 2026',
    status: 'rejected',
    policeStation: 'Sector 34 Police Station, Chandigarh',
    stationDistrict: 'South District Chandigarh',
    remarks: 'Physical site inquiry found the commercial premises locked and non-existent. Signatory failed to produce legal identity credentials.',
    rejectionReason: 'Fake / Unverifiable Physical Office Address',
    verifiedAt: '16 Aug 2026',
    documents: [
      { id: 'cdoc_1', title: 'Submitted Incorporation Form', type: 'Suspect Document', status: 'Flagged', filename: 'unverified_coi.pdf', date: '12 Aug 2026' }
    ]
  }
];

export const WORKER_REJECTION_REASONS = [
  'Criminal Record Found / Pending Charges',
  'Address Not Traced / Untraceable Residence',
  'Discrepancy in Submitted Identity Proof',
  'Adverse Character & Antecedents Report',
  'Other Station Jurisdiction Discrepancy'
];

export const COMPANY_REJECTION_REASONS = [
  'Fake / Unverifiable Physical Office Address',
  'Invalid or Suspended CIN / Registration',
  'Adverse Financial Fraud or Labor Violation Record',
  'Unauthorized Signatory Details',
  'Other Regulatory Non-Compliance'
];
