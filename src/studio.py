"""CUST Studio • Windows desktop."""
import os, sys, queue, threading, ctypes, time, traceback, multiprocessing
from pathlib import Path
import tkinter as tk
from tkinter import ttk, filedialog, messagebox
from PIL import Image, ImageTk, ImageGrab
from engine import HOME, Engine, read_image, degrade, FROZEN
NAV='#0d192f'; INK='#10213b'; BLUE='#2451e9'; MUTED='#526583'; PALE='#eff3fc'; MINT='#69ead1'
FONT='Microsoft YaHei UI'
def label(p,s,size=10,fg=INK,bold=False,**kw):
    return tk.Label(p,text=s,bg=p['bg'],fg=fg,font=(FONT,size,'bold' if bold else 'normal'),bd=0,**kw)
def btn(p,s,fn,bg=PALE,fg=BLUE,**kw):
    return tk.Button(p,text=s,command=fn,font=(FONT,10,'bold'),bg=bg,fg=fg,relief='flat',
        activebackground='#cbd9fc',activeforeground=INK,disabledforeground='#8d9db9',bd=0,
        cursor='hand2',padx=10,pady=7,**kw)
def frame(p,color='white',**kw): return tk.Frame(p,bg=color,**kw)
def preview(im):
    if max(im.size)>2048:
        im.thumbnail((2048,2048),Image.Resampling.LANCZOS)
    return im

class Studio:
    def __init__(self,root):
        self.r=root; root.title('CUST Studio   /   图像超分辨率     1.0')
        root.configure(bg=PALE)
        root.geometry('%dx%d'%(min(1260,root.winfo_screenwidth()-30),min(820,root.winfo_screenheight()-85)))
        root.minsize(940,640)
        root.option_add('*Font',(FONT,10))
        style=ttk.Style();style.theme_use('clam')
        style.configure('TCombobox',padding=6,arrowsize=14)
        style.map('TCombobox',fieldbackground=[('readonly','#f2f5fc')],foreground=[('readonly',INK)])
        style.configure('TProgressbar',background=BLUE,troughcolor=PALE,borderwidth=0)
        self.files=[]; self.engine=Engine(); self.events=queue.Queue(maxsize=3)
        self.busy=False; self.stop=threading.Event(); self.dest=HOME/'outputs'
        self.index=-1; self.before=self.after=None; self.split=.50; self.zoom=1
        self.cx=self.cy=.5; self.pending=None; self.pressed=None
        top=frame(root,NAV);top.pack(fill='x')
        label(top,'CUST',18,'white',True).pack(side='left',padx=(23,4),pady=13)
        label(top,'Studio',18,MINT,True).pack(side='left')
        label(top,'  /   图像超分辨率    ×4',10,'#b9cae5').pack(side='left',padx=12)
        btn(top,'实验与论文  ↗',lambda:self.open('research/index.html'),'#203553','white').pack(side='right',padx=(4,20))
        btn(top,'使用说明',lambda:self.open('README.html'),'#203553','white').pack(side='right',padx=5)
        self.device=label(top,'●   本地处理',9,MINT);self.device.pack(side='right',padx=13)
        area=frame(root,PALE);area.pack(fill='both',expand=True,padx=16,pady=15)
        side=frame(area,width=284);side.pack(side='right',fill='y',padx=(14,0));side.pack_propagate(False)
        panel=frame(side);panel.pack(fill='both',expand=True,padx=18,pady=14)
        label(panel,'处理设置',14,INK,True).pack(anchor='w')
        label(panel,'CUST Small   /   ×4    ·    309,213 参数',9,MUTED).pack(anchor='w',pady=(3,7))
        def select(title,values):
            label(panel,title,10,INK,True).pack(anchor='w',pady=(7,4))
            c=ttk.Combobox(panel,values=values,state='readonly',font=(FONT,10));c.current(0);c.pack(fill='x')
            return c
        self.mode=select('计算设备',['自动  ·  优先 CUDA','NVIDIA CUDA','CPU'])
        self.tile=select('分块大小  /  输入像素',['自动  ·  320 px','160 px  ·  低显存','480 px','整图  ·  上限 1 MP'])
        self.quality=select('额外 JPEG 压缩',['关闭  ·  保留原输入','Q95','Q90','Q75','Q50'])
        self.quality.bind('<<ComboboxSelected>>',lambda e:self.refresh())
        self.choose=btn(panel,'选择输出文件夹',self.folder);self.choose.pack(fill='x',pady=(15,4))
        self.path=label(panel,'',9,MUTED,anchor='w'); self.path.pack(fill='x'); self.showdir()
        self.reveal=btn(panel,'打开结果目录  ↗',self.reveal_dir)
        self.reveal.pack(side='bottom',fill='x',pady=(8,0))
        self.go=btn(panel,'开始 ×4 超分辨率',self.start,BLUE,'white')
        self.go.pack(side='bottom',fill='x',ipady=4)
        self.bar=ttk.Progressbar(panel,maximum=100); self.bar.pack(side='bottom',fill='x',pady=(5,10))
        self.status=label(panel,'',9,MUTED,anchor='w',wraplength=244,justify='left')
        self.status.pack(side='bottom',fill='x')
        main=frame(area);main.pack(fill='both',expand=True)
        tools=frame(main);tools.pack(fill='x',padx=14,pady=12)
        self.pick=btn(tools,'＋ 导入图片',self.select_files,BLUE,'white');self.pick.pack(side='left')
        self.example=btn(tools,'载入示例',self.examples);self.example.pack(side='left',padx=8)
        self.title=label(tools,'',10,INK,True);self.title.pack(side='left',padx=6)
        for txt,z in [('4×',4),('2×',2),('适应',1)]:
            btn(tools,txt,lambda z=z:self.magnify(z)).pack(side='right',padx=2)
        self.canvas=tk.Canvas(main,bg='#101f37',highlightthickness=0,width=200,height=170,cursor='crosshair')
        bottom=frame(main);bottom.pack(side='bottom',fill='x',padx=16,pady=(6,12))
        self.info=label(bottom,'',10,INK,True); self.info.pack(anchor='w',pady=(0,6))
        row=frame(bottom);row.pack(fill='x')
        self.count=label(row,'',9,MUTED);self.count.pack(side='left')
        label(row,'左键移动分界线   ·   滚轮缩放   ·   右键平移',9,MUTED).pack(side='right')
        self.list=tk.Listbox(bottom,height=3,exportselection=False,relief='flat',bg='#f4f7fd',fg=INK,
                              bd=0,font=(FONT,10),selectbackground='#d6e4ff',selectforeground=BLUE,
                              highlightthickness=0,activestyle='none')
        self.list.pack(fill='x',pady=(6,0))
        self.list.bind('<<ListboxSelect>>',self.select_row)
        self.canvas.pack(fill='both',expand=True,padx=14)
        c=self.canvas
        c.bind('<Configure>',lambda e:self.redraw())
        c.bind('<Button-1>',self.wipe);c.bind('<B1-Motion>',self.wipe)
        c.bind('<MouseWheel>',lambda e:self.magnify(min(8,max(1,self.zoom*(1.25 if e.delta>0 else .8)))))
        c.bind('<Button-3>',lambda e:setattr(self,'pressed',(e.x,e.y,self.cx,self.cy)))
        c.bind('<B3-Motion>',self.pan)
        root.bind('<Control-o>',lambda e:self.select_files() if not self.busy else None)
        root.protocol('WM_DELETE_WINDOW',self.close)
        self.examples();root.after(50,self.receive)
    def showdir(self):
        s=str(self.dest);self.path.configure(text=s if len(s)<29 else '…'+s[-28:])
    def open(self,name):
        path=HOME/name
        if path.is_file(): os.startfile(str(path))
        else: messagebox.showinfo('可选资料','当前包未附带该文件，请查看 README.md。')
    def folder(self):
        d=filedialog.askdirectory(title='保存 PNG 和本地处理记录')
        if d:self.dest=Path(d);self.showdir()
    def reveal_dir(self):
        try:self.dest.mkdir(parents=True,exist_ok=True);os.startfile(str(self.dest))
        except OSError as e:messagebox.showerror('无法打开目录',str(e))
    def select_files(self):
        fs=filedialog.askopenfilenames(title='选择一张或多张图片，将替换当前队列',filetypes=[('图片','*.jpg *.jpeg *.png *.webp *.bmp')])
        if fs:self.queue_files([Path(p) for p in fs])
    def examples(self):self.queue_files([HOME/'samples'/'street.png'])
    def queue_files(self,paths):
        self.files=list(paths);self.results={};self.errors={};self.list.delete(0,'end')
        for i,p in enumerate(paths):self.list.insert('end',f'  {i+1:02}     {p.name}   ·   待处理')
        self.count.config(text=f'处理队列    /    {len(paths)} 张')
        self.index=0;self.bar['value']=0;self.refresh()
    def select_row(self,event):
        if not self.busy and self.list.curselection():
            self.index=self.list.curselection()[0];self.refresh()
    def q(self):return [0,95,90,75,50][self.quality.current()]
    def focus_row(self):
        self.list.selection_clear(0,'end');self.list.selection_set(self.index);self.list.see(self.index)
        self.title.config(text=self.files[self.index].name[:21])
    def refresh(self):
        self.focus_row();self.zoom=1;self.cx=self.cy=self.split=.5
        self.before=self.after=None
        try:
            im=degrade(read_image(self.files[self.index]),self.q())
            self.input_size=im.size
            self.before=preview(im)
            res=self.results.get(self.index)
            if res and res[1]['jpeg']==self.q():
                with Image.open(res[0]) as x:self.after=preview(x).copy()
                self.status.config(text=f"已保存   ·   {res[1]['seconds']:.2f} 秒")
            else:self.status.config(text='就绪   ·   点击开始处理整个队列')
            self.dimensions()
        except Exception as e:self.status.config(text=str(e)[:65]);self.info.config(text='无法读取此文件')
        if self.index in self.errors:self.status.config(text=self.errors[self.index][:70])
        self.redraw()
    def dimensions(self):
        w,h=self.input_size
        self.info.config(text=f'{w} × {h}   →   {w*4} × {h*4} px       /       '+
                         ('Bicubic     ↔     CUST Small' if self.after else '输入预览    ·    等待重建'))
    def magnify(self,z):
        self.zoom=z
        if z==1:self.cx=self.cy=.5
        self.redraw()
    def wipe(self,e):
        if hasattr(self,'bounds'):
            x,y,w,h=self.bounds;self.split=min(.99,max(.01,(e.x-x)/w));self.redraw()
    def pan(self,e):
        if self.pressed and hasattr(self,'bounds'):
            a,b,c,d=self.pressed
            self.cx=c-(e.x-a)/self.bounds[2]/self.zoom;self.cy=d-(e.y-b)/self.bounds[3]/self.zoom
            self.redraw()
    def redraw(self):
        if not self.pending:self.pending=self.r.after(15,self.paint)
    def paint(self):
        self.pending=None;c=self.canvas;c.delete('all')
        if not self.before:return
        W,H=c.winfo_width(),c.winfo_height()
        iw,ih=self.input_size
        f=min((W-24)/iw,(H-24)/ih);w,h=max(1,round(f*iw)),max(1,round(f*ih))
        x=(W-w)//2;y=(H-h)//2;self.bounds=x,y,w,h
        r=.5/self.zoom; self.cx=min(1-r,max(r,self.cx));self.cy=min(1-r,max(r,self.cy))
        def scale(src):
            a,b=src.size
            box=(max(0,(self.cx-r)*a),max(0,(self.cy-r)*b),min(a,(self.cx+r)*a),min(b,(self.cy+r)*b))
            return src.resize((w,h),Image.Resampling.BICUBIC,box=box)
        pic=scale(self.before);cut=round(w*self.split)
        if self.after:
            right=scale(self.after);pic.paste(right.crop((cut,0,w,h)),(cut,0))
        self.photo=ImageTk.PhotoImage(pic)
        c.create_image(x,y,anchor='nw',image=self.photo)
        def badge(a,s,color):
            c.create_rectangle(a,18,a+99,46,fill=color,width=0)
            c.create_text(a+50,32,text=s,fill='white',font=('Segoe UI',10,'bold'))
        badge(18,'Bicubic' if self.after else 'INPUT',NAV)
        if self.after:
            badge(W-117,'CUST ×4',BLUE)
            a=x+cut;b=y+h//2
            c.create_line(a,y,a,y+h,width=2,fill='white')
            c.create_oval(a-17,b-17,a+17,b+17,fill='white',outline='')
            c.create_text(a,b,text='↔',font=('Segoe UI',15,'bold'),fill=INK)
    def lock(self,on):
        self.busy=on
        for b in [self.pick,self.example,self.choose]:b.config(state='disabled' if on else 'normal')
        for b in [self.mode,self.tile,self.quality]:b.config(state='disabled' if on else 'readonly')
        self.go.config(text='停止处理' if on else '开始 ×4 超分辨率',bg='#a43e36' if on else BLUE,state='normal')
    def start(self):
        if self.busy:
            self.stop.set();self.go.config(state='disabled',text='正在停止…');return
        self.stop.clear();self.results={};self.errors={};self.bar['value']=0
        self.lock(True);self.index=0;self.refresh()
        self.list.delete(0,'end')
        for i,p in enumerate(self.files):self.list.insert('end',f'  {i+1:02}     {p.name}   ·   等待')
        settings=(self.files,self.dest,['auto','cuda','cpu'][self.mode.current()],[320,160,480,0][self.tile.current()],self.q())
        self.status.config(text='正在准备本地模型…')
        def work():
            emit=lambda *e:self.events.put(e)
            try:
                emit('device',self.engine.load(settings[2]))
                log=self.engine.run(*settings,self.stop,emit);emit('done',str(log))
            except Exception as ex:emit('failed',str(ex),traceback.format_exc())
        threading.Thread(target=work,daemon=True).start()
    def mark(self,i,s):
        self.list.delete(i);self.list.insert(i,f'  {i+1:02}     {self.files[i].name}   ·   {s}')
        self.index=i;self.focus_row()
    def receive(self):
        try:
            while True:
                ev,*args=self.events.get_nowait()
                if ev=='device':self.device.config(text='●   '+args[0])
                if ev=='progress':
                    i,j,n=args;self.bar['value']=100*(i+j/n)/len(self.files)
                    self.status.config(text=f'第 {i+1} / {len(self.files)} 张    ·    分块 {j} / {n}')
                if ev=='error':
                    i,s=args;self.errors[i]=s;self.mark(i,'失败   '+s[:32])
                if ev=='result':
                    i,im,sr,out,rec=args
                    self.results[i]=(out,rec);self.input_size=im.size
                    self.before=preview(im);self.after=sr;self.zoom=1;self.cx=self.cy=.5
                    self.mark(i,f"已保存    {rec['seconds']:.2f} s");self.dimensions();self.redraw()
                if ev=='failed':
                    self.lock(False);self.status.config(text=args[0][:64]);self.failure=args[1]
                    if not hasattr(self,'on_done'): messagebox.showerror('处理未完成',args[0])
                    else:self.on_done()
                if ev=='done':
                    self.lock(False);self.log=args[0]
                    msg='已停止' if self.stop.is_set() else '完成'
                    if not self.stop.is_set():self.bar['value']=100
                    if self.errors:self.refresh()
                    self.status.config(text=msg+f'   ·   已保存 {len(self.results)} 张   /   失败 {len(self.errors)} 张'+
                        ('   ·   选中失败项查看原因' if self.errors else ''))
                    if hasattr(self,'on_done'): self.on_done()
        except queue.Empty:pass
        finally:self.r.after(60,self.receive)
    def close(self):
        if self.busy:
            self.stop.set();self.go.config(state='disabled',text='停止后关闭…');self.r.after(200,self.close)
        else:self.r.destroy()

def verify_gui(app,directory):
    # Exercise the normal queue, button callbacks, preview and PNG export on local samples.
    import json
    d=Path(directory).resolve();d.mkdir(parents=True,exist_ok=True)
    app.dest=d;app.showdir()
    app.r.geometry('1240x790')
    def done():
        def save():
            record=dict(error=getattr(app,'failure',None),errors=app.errors,results=[p.name for p,r in app.results.values()],
                        device=app.engine.name if app.engine.device else None,status=app.status['text'])
            try:
                app.r.update_idletasks()
                hwnd=ctypes.windll.user32.GetParent(app.r.winfo_id())
                if hwnd:ImageGrab.grab(window=hwnd).save(d/'window.png')
            except Exception as e:record['capture']=str(e)
            (d/'gui.json').write_text(json.dumps(record,ensure_ascii=False,indent=2),encoding='utf8')
            app.r.destroy()
        app.r.after(650,save)
    app.on_done=done
    app.queue_files([HOME/'samples/portrait.png',HOME/'samples/street.png'])
    app.r.after(350,app.go.invoke)

if __name__=='__main__':
    multiprocessing.freeze_support()
    if os.name=='nt':ctypes.windll.user32.SetProcessDPIAware()
    root=tk.Tk(); app=Studio(root)
    if len(sys.argv)==3 and sys.argv[1]=='--verify-gui':verify_gui(app,sys.argv[2])
    root.mainloop()
