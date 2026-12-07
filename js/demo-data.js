/* Data contoh untuk Mode demo (dipakai hanya jika PROKERIN_API belum diisi). Akun demo BUKAN akun asli. */
(()=>{
const d=(n)=>{const x=new Date();x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)};
const P=(id,ormawa,owner,program,waktu,jenis,anggaran,o={})=>({id,ormawa,pemilik:owner,program,waktu,jenis,anggaran:jenis==='Dana'?String(anggaran):'',pj:'Nama PJ',kontak:'081234567890',tautan:'https://example.com',deskripsi:'',status:'Ditinjau',catatan:'',status_kem:'',catatan_kem:'',nominal_acc:'',dibuat:d(-20),arsip:'',...o});
window.DEMO={
proker:[
 P(1,'UKM Demo','ormawa','Latihan Rutin Semester Genap',d(25),'Dana',500000),
 P(2,'UKM Demo','ormawa','Seminar Literasi Digital',d(-10),'Dana',1500000,{status:'Diterima',status_kem:'Disetujui',nominal_acc:'1500000'}),
 P(3,'UKM Demo','ormawa','Bakti Sosial Desa Binaan',d(40),'Non Dana','',{status:'Revisi',catatan:'Lengkapi rincian susunan panitia pada proposal.'}),
 P(4,'UKM Demo','ormawa','Workshop Desain Poster',d(12),'Dana',750000,{status:'Diterima',status_kem:'Menunggu'}),
 P(5,'HMP Contoh','hmp-contoh','Pelatihan Kepemimpinan',d(30),'Dana',2000000,{status:'Diterima',status_kem:'Revisi',catatan_kem:'Rincian anggaran konsumsi belum sesuai standar.'}),
 P(6,'HMP Contoh','hmp-contoh','Turnamen Futsal Antar Kelas',d(-30),'Dana',1200000,{status:'Diterima',status_kem:'Disetujui',nominal_acc:'600000'}),
 P(7,'UKM Seni Contoh','ukm-seni','Pentas Seni Akhir Tahun',d(60),'Dana',3000000),
 P(8,'BEM','admin','Rapat Kerja Tahunan',d(15),'Non Dana','',{status:'Diterima',status_kem:'Menunggu'}),
 P(10,'UKM Demo','ormawa','Latihan Gabungan Antar Cabang',d(-5),'Dana',300000,{status:'Diterima',status_kem:'Disetujui',nominal_acc:'300000'}),
 P(9,'HMP Contoh','hmp-contoh','Bedah Buku Pendidikan',d(-50),'Non Dana','',{status:'Diterima',status_kem:'Disetujui',arsip:'ya'})
],
lpj:[
 {...P(1,'UKM Demo','ormawa','Seminar Literasi Digital',d(-10),'Dana',1500000,{status:'Ditinjau',nominal_acc:'1500000'}),proker_id:'2',kritik_saran:'Waktu sosialisasi kurang panjang.'},
 {...P(2,'HMP Contoh','hmp-contoh','Turnamen Futsal Antar Kelas',d(-30),'Dana',1200000,{status:'Diterima',status_kem:'Menunggu',nominal_acc:'600000'}),proker_id:'6',kritik_saran:''},
 {...P(3,'HMP Contoh','hmp-contoh','Bedah Buku Pendidikan',d(-50),'Non Dana','',{status:'Diterima',status_kem:'Disetujui'}),proker_id:'9',kritik_saran:''}
],
users:[
 {username:'admin',nama:'Super Admin Demo',role:'admin',ormawa:''},
 {username:'kemahasiswaan',nama:'Staf Kemahasiswaan Demo',role:'kemahasiswaan',ormawa:''},
 {username:'ormawa',nama:'Pengurus UKM Demo',role:'ormawa',ormawa:'UKM Demo'},
 {username:'hmp-contoh',nama:'Pengurus HMP Contoh',role:'ormawa',ormawa:'HMP Contoh'},
 {username:'ukm-seni',nama:'Pengurus UKM Seni Contoh',role:'ormawa',ormawa:'UKM Seni Contoh'},
 {username:'ukm-baru',nama:'Pengurus UKM Baru',role:'ormawa',ormawa:'UKM Baru'}
]};
})();
