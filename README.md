# FitLife Hub - phan he Nhan su va Dieu chuyen

```
Project/
  sql/      01_schema_nhan_su.sql, 02_sinh_du_lieu.sql, 03_kich_ban_kiem_thu.sql, 04_function.sql
  source/
    app.py          menu chinh va dieu huong (Streamlit)
    config.py       doc cau hinh, dung Connection String
    db.py           tang truy cap du lieu (query, call_proc, measure)
    setup_db.py     chay sql/01, 02, 04 + tao LSCT_HEAP bang mot lenh
    export_csv.py   xuat cac bang ra data/*.csv (tuy chon)
    views/          cac man hinh
  data/     du lieu CSV (neu xuat)
```

## Cai dat va chay
1. Cai ODBC Driver 18 for SQL Server va Python 3.
2. Trong thu muc `source`:
   ```
   pip install -r requirements.txt
   copy config.example.ini config.ini        # Windows; sua server / tai khoan
   python setup_db.py                        # tao CSDL, sinh du lieu (1-3 phut)
   streamlit run app.py
   ```
3. `sql/03_kich_ban_kiem_thu.sql` KHONG chay bang script: mo trong SSMS / VS Code va chay tung khoi
   (chon khoi giua hai dong `GO`) de chup ket qua truoc/sau.

## Lenh phu
- `python setup_db.py --yes`            khong hoi xac nhan
- `python setup_db.py --only 01 04`     chi chay mot so buoc (01, 02, 04)
- `python export_csv.py`                xuat CSV vao data/

## Chuc nang <-> kich ban
| Man hinh | Kich ban | Thao tac |
|---|---|---|
| Nhan vien: tim kiem va ho so | NS5 | Tim kiem, them (sp_ThemNhanVien) |
| Dieu chuyen, doi luong, nghi viec | NS2, NS4 | Sua / xoa mem qua stored procedure |
| Luong va hoa hong PT | NS3, NS6 | Thong ke, tinh luong thang |
| Do hieu nang truoc/sau | NS1, NS5, NS6 | So sanh co/khong co giai phap |
