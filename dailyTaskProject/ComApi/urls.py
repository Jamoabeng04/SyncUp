from django.urls import path, include
from ComApi.views import *

urlpatterns = [
    path('createCom/',createCom,name='createCom'),
    path('joinCom/',joinCom,name='joinCom'),
    path('allcom/',allcom,name='allcom'),
    path('comlist/',comlist,name='comlist'),
    path('comDetails/<int:pk>/',comDetails,name='comDetails'),
    path('comPosts/<int:pk>/',comPosts,name='comPosts'),
    path('comTasks/<int:pk>/',comTasks,name='comTasks'),
    path('addComTask/',addComTask,name='addComTask'),
    path('communitychats/<int:pk>/',communitychats,name='communitychats'),
    path('sendcommunitychat/<int:pk>/',sendcommunitychat,name='sendcommunitychat'),
] 