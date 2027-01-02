SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[MachineLoss] (
    [SumDate] date NOT NULL,
    [Machine] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Loss] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [LossTime] int NOT NULL,
    [EventTime] datetime NOT NULL CONSTRAINT [DF_MachineKPI_EventTime] DEFAULT (getdate()),
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL CONSTRAINT [DF_MachineKPI_EventUser] DEFAULT ('SYSTEM'),
    CONSTRAINT [PK_MachineKPI] PRIMARY KEY CLUSTERED ([SumDate] ASC, [Machine] ASC, [Loss] ASC)
);
GO
