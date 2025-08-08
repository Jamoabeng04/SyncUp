from django.urls import path, include
from .views import *


urlpatterns = [
    path('register/',register,name='register'),
    path('login/',login,name='login'),
    path('home/',home,name='home'),
    path('userProfile/<int:pk>/',userProfile,name='userProfile'),
    path('tasklist/',tasklist,name='tasklist'),
    path('taskDetails/<int:pk>/',taskDetails,name='taskDetails'),
    path('addTask/',addTask,name='addTask'),
    path('categorylist/',categorylist,name='categorylist'),
    path('categoryDetails/<int:pk>/',categoryDetails,name='categoryDetails'),
    path('addCategory/',addCategory,name='addCategory'),
    path('catTask/<int:pk>/',catTask,name='catTask'),
    path('startTask/<int:pk>/',startTask,name='startTask'),
    path('completeTask/<int:pk>/',completeTask,name='completeTask'),
    path('register_device/', register_device, name='register_device'),
    path('createReminder/<int:pk>/',createReminder,name='createReminder'),
    path('deleteTask/<int:pk>/',deleteTask,name='deleteTask'),
]