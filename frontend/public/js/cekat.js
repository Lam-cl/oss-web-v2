!function(c,e,k,a,t){
c.mychat=c.mychat||{server:"https://live.cekat.ai/widget.js",iframeWidth:"400px",iframeHeight:"700px",accessKey:"Ivan-x8nXu6Vx",offsetX:24,offsetY:24,position:"bottom-left"};
var q=[];
c.Cekat=function(){q.push(arguments)};
c.Cekat.q=q;
a=e.createElement(k);
t=e.getElementsByTagName(k)[0];
a.async=1;
a.src=c.mychat.server;
t.parentNode.insertBefore(a,t);
}(window,document,"script");